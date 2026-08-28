type ButtonProps = {
  children: React.ReactNode;
  variant?: "primary" | "secondary";
  onClick?: () => void;
  type?: "button" | "submit";
};

export default function Button({ children, variant = "primary", onClick, type = "button" }: ButtonProps) {
  const base = "py-2 px-4 rounded-md font-medium transition-colors";
  const primary = "bg-primary text-on-primary hover:bg-primary-container";
  const secondary = "bg-white border border-border-subtle text-text-main hover:bg-surface-container-low";

  const classes = base + " " + (variant === "primary" ? primary : secondary);

  return (
    <button type={type} onClick={onClick} className={classes}>
      {children}
    </button>
  );
}