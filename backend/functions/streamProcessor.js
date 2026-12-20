import { unmarshall } from "@aws-sdk/util-dynamodb";
import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";
import { QueryCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { ddb } from "../shared/ddb.js";
import { BUNDLE_STATUS, DETOUR_RADIUS_KM, URGENCY } from "../shared/constants.js";
import { haversineKm } from "../shared/geo.js";

const sns = new SNSClient({});
const BUNDLES_TABLE = process.env.BUNDLES_TABLE || "DispatchBundles";
const ALERTS_TOPIC_ARN = process.env.ALERTS_TOPIC_ARN || "";

/**
 * Determines whether a DynamoDB Stream record represents an escalation to CRITICAL urgency.
 */
export function isCriticalEscalation(newImage, oldImage) {
  if (!newImage || !newImage.recordType?.startsWith("ITEM#")) return false;
  return (
    newImage.urgency === URGENCY.CRITICAL &&
    oldImage?.urgency !== URGENCY.CRITICAL
  );
}

export async function handler(event) {
  const records = event?.Records || [];
  let proposedCount = 0;

  for (const record of records) {
    if (record.eventName !== "MODIFY" && record.eventName !== "INSERT") continue;

    const newImage = record.dynamodb?.NewImage
      ? unmarshall(record.dynamodb.NewImage)
      : null;
    const oldImage = record.dynamodb?.OldImage
      ? unmarshall(record.dynamodb.OldImage)
      : null;

    if (!isCriticalEscalation(newImage, oldImage)) continue;

    const targetItemType = newImage.itemType;
    const targetShelterId = newImage.shelterId;
    const targetLat = newImage.lat;
    const targetLng = newImage.lng;

    // Query active CLAIMED and IN_TRANSIT bundles for potential non-destructive detour
    const activeStatuses = [BUNDLE_STATUS.CLAIMED, BUNDLE_STATUS.IN_TRANSIT];
    const queries = activeStatuses.map((status) =>
      ddb.send(
        new QueryCommand({
          TableName: BUNDLES_TABLE,
          IndexName: "StatusItemIndex",
          KeyConditionExpression: "#s = :status",
          ExpressionAttributeNames: { "#s": "status" },
          ExpressionAttributeValues: { ":status": status },
        })
      )
    );

    const results = await Promise.all(queries);
    const activeBundles = results.flatMap((r) => r.Items || []);

    for (const bundle of activeBundles) {
      if (bundle.shelterId === targetShelterId) continue;
      const hasMatchingItem = (bundle.items || []).some(
        (it) => it.itemType === targetItemType
      );
      if (!hasMatchingItem) continue;

      if (
        typeof bundle.lat === "number" &&
        typeof bundle.lng === "number" &&
        typeof targetLat === "number" &&
        typeof targetLng === "number"
      ) {
        const dist = haversineKm(bundle.lat, bundle.lng, targetLat, targetLng);
        if (dist > DETOUR_RADIUS_KM) continue;
      }

      try {
        await ddb.send(
          new UpdateCommand({
            TableName: BUNDLES_TABLE,
            Key: { bundleId: bundle.bundleId },
            UpdateExpression:
              "SET #s = :redirectProposed, proposedShelterId = :targetShelter, updatedAt = :now",
            ConditionExpression: "#s IN (:claimed, :inTransit)",
            ExpressionAttributeNames: { "#s": "status" },
            ExpressionAttributeValues: {
              ":redirectProposed": BUNDLE_STATUS.REDIRECT_PROPOSED,
              ":targetShelter": targetShelterId,
              ":claimed": BUNDLE_STATUS.CLAIMED,
              ":inTransit": BUNDLE_STATUS.IN_TRANSIT,
              ":now": new Date().toISOString(),
            },
          })
        );
        proposedCount++;

        if (ALERTS_TOPIC_ARN) {
          await sns.send(
            new PublishCommand({
              TopicArn: ALERTS_TOPIC_ARN,
              Subject: `StrayShield Detour Proposal: ${targetShelterId} CRITICAL`,
              Message: JSON.stringify({
                event: "DETOUR_PROPOSED",
                bundleId: bundle.bundleId,
                volunteerId: bundle.volunteerId,
                proposedShelterId: targetShelterId,
                itemType: targetItemType,
              }),
            })
          );
        }
      } catch (err) {
        if (err?.name !== "ConditionalCheckFailedException") {
          console.error("Stream detour update failed:", err);
        }
      }
    }
  }

  return { status: "ok", proposedCount };
}

