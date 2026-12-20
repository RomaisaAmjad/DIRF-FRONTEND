import { createTheme, rem } from "@mantine/core";

export const theme = createTheme({
  primaryColor: "brand",
  colors: {
    brand: [
      "#f1f0ff",
      "#cac6f9ff",
      "#b1aeeeff",
      "#aea9ff",
      "#564cc1ff",
      "#5147c2ff",
      "#493eacff",
      "#3e32a2ff",
      "#191076ff",
      "#2a2183ff",
    ],
    success: [
      "#eaf7f0",
      "#d4f0e0",
      "#b0e2c7",
      "#86d2ab",
      "#5fc392",
      "#43b880",
      "#35b477",
      "#299e65",
      "#208c58",
      "#14794a",
    ],
  },
  fontFamily: "Arial, system-ui, sans-serif",
  headings: {
    fontFamily: "Georgia, serif",
    fontWeight: "600",
  },
  defaultRadius: "lg",
  spacing: {
    xs: rem(8),
    sm: rem(12),
    md: rem(16),
    lg: rem(24),
    xl: rem(32),
  },
  components: {
    Button: {
      defaultProps: {
        radius: "md",
      },
    },
    Paper: {
      defaultProps: {
        radius: "lg",
        withBorder: true,
        shadow: "xs",
      },
    },
    TextInput: {
      defaultProps: {
        radius: "md",
      },
    },
    PasswordInput: {
      defaultProps: {
        radius: "md",
      },
    },
    Select: {
      defaultProps: {
        radius: "md",
      },
    },
    Switch: {
      defaultProps: {
        withThumbIndicator: false,
      },
    },
  },
});
