import type { Config } from "tailwindcss";
import forms from "@tailwindcss/forms";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        accent: "#C45127",
        success: "#2E6B4E",
        "on-success": "#FBF9F5",
        warning: "#9E6312",
        "on-warning": "#FBF9F5",
        error: "#BA1A1A",
        "on-error": "#FBF9F5",
        "light-primary": "#A33910",
        "light-on-primary": "#FBF9F5",
        "light-primary-container": "#C45127",
        "light-on-primary-container": "#FDFCFB",
        "light-secondary": "#5C534C",
        "light-on-secondary": "#FBF9F5",
        "light-secondary-container": "#E7E1D7",
        "light-on-secondary-container": "#1E1A17",
        "light-background": "#F6F2EC",
        "light-on-background": "#1E1A17",
        "light-surface": "#F6F2EC",
        "light-surface-container-lowest": "#FBF9F5",
        "light-surface-container-low": "#EFEAE2",
        "light-surface-container": "#E7E1D7",
        "light-surface-container-high": "#DED7CC",
        "light-on-surface": "#1E1A17",
        "light-on-surface-variant": "#5C534C",
        "light-outline": "#8C8178",
        "light-outline-variant": "#D6CEC4",
        "light-inverse-surface": "#27221F",
        "light-inverse-on-surface": "#F2ECE4",
        "dark-primary": "#E86B3F",
        "dark-on-primary": "#1E1410",
        "dark-primary-container": "#A33910",
        "dark-on-primary-container": "#F2ECE4",
        "dark-secondary": "#B8AFA6",
        "dark-on-secondary": "#171412",
        "dark-secondary-container": "#27221F",
        "dark-on-secondary-container": "#F2ECE4",
        "dark-background": "#171412",
        "dark-on-background": "#F2ECE4",
        "dark-surface": "#171412",
        "dark-surface-container-lowest": "#120F0E",
        "dark-surface-container-low": "#1F1B18",
        "dark-surface-container": "#27221F",
        "dark-surface-container-high": "#312B27",
        "dark-on-surface": "#F2ECE4",
        "dark-on-surface-variant": "#B8AFA6",
        "dark-outline": "#7E746B",
        "dark-outline-variant": "#36302B",
        "dark-inverse-surface": "#F2ECE4",
        "dark-inverse-on-surface": "#1E1A17",
      },
      borderRadius: {
        sm: "4px",
        DEFAULT: "8px",
        md: "12px",
        lg: "16px",
        xl: "20px",
        "2xl": "24px",
        "3xl": "32px",
        full: "9999px",
      },
      fontFamily: {
        display: ['"Instrument Serif"', "serif"],
        headline: ['"Instrument Serif"', "serif"],
        title: ['"Instrument Sans"', "sans-serif"],
        body: ['"Instrument Sans"', "sans-serif"],
        label: ['"Instrument Sans"', "sans-serif"],
        mono: ['"Spline Sans Mono"', "monospace"],
      },
      fontSize: {
        "display-lg": [
          "54px",
          { lineHeight: "58px", letterSpacing: "-0.5px", fontWeight: "400" },
        ],
        "display-lg-mobile": [
          "32px",
          { lineHeight: "36px", letterSpacing: "-0.25px", fontWeight: "400" },
        ],
        "headline-lg": [
          "34px",
          { lineHeight: "40px", letterSpacing: "-0.25px", fontWeight: "400" },
        ],
        "headline-md": [
          "24px",
          { lineHeight: "30px", letterSpacing: "-0.15px", fontWeight: "400" },
        ],
        "title-lg": [
          "18px",
          { lineHeight: "24px", letterSpacing: "-0.1px", fontWeight: "600" },
        ],
        "title-md": [
          "15px",
          { lineHeight: "20px", letterSpacing: "0px", fontWeight: "600" },
        ],
        "body-lg": [
          "16px",
          { lineHeight: "24px", letterSpacing: "0px", fontWeight: "400" },
        ],
        "body-md": [
          "14px",
          { lineHeight: "20px", letterSpacing: "0px", fontWeight: "400" },
        ],
        "label-lg": [
          "13px",
          { lineHeight: "18px", letterSpacing: "0.1px", fontWeight: "600" },
        ],
        "label-sm": [
          "12px",
          { lineHeight: "16px", letterSpacing: "0.3px", fontWeight: "500" },
        ],
        "mono-md": [
          "13px",
          { lineHeight: "18px", letterSpacing: "0px", fontWeight: "500" },
        ],
      },
    },
  },
  plugins: [forms],
};

export default config;

