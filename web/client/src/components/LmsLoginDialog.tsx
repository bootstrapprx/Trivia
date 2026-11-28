import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginWithLms, onOpenLmsLogin } from "@/lib/lms-auth";
import { trpc } from "@/lib/trpc";
import { useEffect, useState, type FormEvent } from "react";

export function LmsLoginDialog() {
  const utils = trpc.useUtils();
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => onOpenLmsLogin(() => {
    setError(null);
    setOpen(true);
  }), []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!username.trim() || !password) {
      setError("Informe usuário e senha do LMS.");
      return;
    }

    setPending(true);
    setError(null);
    try {
      await loginWithLms(username.trim(), password);
      setPassword("");
      setOpen(false);
      await utils.auth.me.invalidate();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível entrar.");
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Entrar na Trivia</DialogTitle>
          <DialogDescription>
            Use o usuário e a senha do LMS Trivia. Suas credenciais são validadas pelo servidor.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="lms-username">Usuário do LMS</Label>
            <Input
              id="lms-username"
              name="username"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="seu.usuario"
              disabled={pending}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lms-password">Senha</Label>
            <Input
              id="lms-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={pending}
              required
            />
          </div>
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Entrando..." : "Entrar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
