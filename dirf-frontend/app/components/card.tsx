type CardProps = {
  children: React.ReactNode;
  className?: string;
};

export default function Card({ children, className = "" }: CardProps) {
  return (
    <div className={"bg-white border border-border-subtle rounded-2xl p-5 " + className}>
      {children}
    </div>
  );
}