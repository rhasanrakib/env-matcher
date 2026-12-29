"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

const COPY = {
  "sign-in": {
    title: "Sign in",
    description: "Use your email and password.",
    submit: "Sign in",
    prompt: "No account yet?",
    link: { href: "/sign-up", label: "Create one" },
  },
  "sign-up": {
    title: "Create account",
    description: "Only you will see the projects you add.",
    submit: "Create account",
    prompt: "Already have an account?",
    link: { href: "/sign-in", label: "Sign in" },
  },
} as const;

export function AuthForm({ mode }: { mode: keyof typeof COPY }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const copy = COPY[mode];
  const isSignUp = mode === "sign-up";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    setPending(true);
    setError(undefined);
    try {
      const result = isSignUp
        ? await authClient.signUp.email({
            name: String(form.get("name")),
            email,
            password,
          })
        : await authClient.signIn.email({ email, password });
      if (!result.error) {
        router.replace("/projects");
        router.refresh();
        return; // Stay disabled until the next page opens.
      }
      setError(result.error.message || "Could not sign in. Please try again.");
    } catch {
      setError("Could not reach the server. Please try again.");
    }
    setPending(false);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>{copy.title}</h1>
        </CardTitle>
        <CardDescription>{copy.description}</CardDescription>
      </CardHeader>
      <CardContent>
        {/* method="post" keeps the password out of the URL if JS has not loaded. */}
        <form onSubmit={submit} method="post" className="grid gap-4">
          {isSignUp && (
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" autoComplete="name" required />
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              minLength={isSignUp ? 8 : undefined}
              maxLength={128}
              aria-describedby={isSignUp ? "password-hint" : undefined}
              required
            />
            {isSignUp && (
              <p id="password-hint" className="text-xs text-muted-foreground">
                At least 8 characters. It cannot be reset if you forget it.
              </p>
            )}
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" disabled={pending}>
            {copy.submit}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {copy.prompt}{" "}
            <Link
              href={copy.link.href}
              className="text-foreground underline underline-offset-4"
            >
              {copy.link.label}
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
