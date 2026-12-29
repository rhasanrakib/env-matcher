import { EyeIcon, EyeOffIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

/** `undefined` means the key is missing, which is different from empty. */
export function SecretValue({
  value,
  revealed,
}: {
  value: string | undefined;
  revealed: boolean;
}) {
  if (value === undefined) {
    return <span className="text-muted-foreground">Not set</span>;
  }
  if (value === "") {
    return <span className="text-muted-foreground italic">Empty</span>;
  }
  if (!revealed) {
    return <span aria-label="Hidden value">••••••••</span>;
  }
  return (
    <span className="font-mono break-all whitespace-pre-wrap">{value}</span>
  );
}

export function RevealButton({
  name,
  revealed,
  onClick,
}: {
  name: string;
  revealed: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={`${revealed ? "Hide" : "Show"} value of ${name}`}
      onClick={onClick}
    >
      {revealed ? <EyeOffIcon /> : <EyeIcon />}
    </Button>
  );
}
