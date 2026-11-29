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
      <DialogContent className="sm:max-w-md border-[#d8dad2] bg-[#f9f8f4] text-[#202827]">
        <DialogHeader>
          <span className="text-[10px] font-extrabold tracking-[0.16em] text-[#dd674f] uppercase">
            ACESSO UNIFICADO · ALUNO & PROFESSOR
          </span>
          <DialogTitle className="font-['DM_Serif_Display',serif] text-3xl font-normal text-[#183432]">
            Entrar na Trivia
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-[#6b7770]">
            Entre com seu e-mail ou usuário cadastrado na plataforma Kodoo/Trivia. Contas docentes recebem automaticamente acesso ao Painel do Professor.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <Label htmlFor="lms-username" className="text-xs font-semibold text-[#334842]">
              E-mail ou usuário
            </Label>
            <Input
              id="lms-username"
              name="username"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="voce@exemplo.com"
              className="border-[#cfd4cc] bg-white text-[#202827]"
              disabled={pending}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lms-password" className="text-xs font-semibold text-[#334842]">
              Senha
            </Label>
            <Input
              id="lms-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="border-[#cfd4cc] bg-white text-[#202827]"
              disabled={pending}
              required
            />
          </div>
          {error && <p className="text-xs font-medium text-[#c54b34]" role="alert">{error}</p>}
          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="border-[#cfd4cc] bg-transparent text-[#3d5049]"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="border-0 bg-[#e76f51] text-white hover:bg-[#cd5d46]"
              disabled={pending}
            >
              {pending ? "Autenticando..." : "Entrar na estação"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
