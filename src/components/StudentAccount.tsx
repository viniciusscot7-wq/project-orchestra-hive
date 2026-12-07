import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LogOut, Clock3 } from "lucide-react";
import { useStudent } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { getStudyAccount } from "@/lib/student.functions";
import { Button } from "@/components/ui/button";

export function StudentAccount() {
  const { user, loading } = useStudent();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }
  if (loading) return <span className="text-xs text-muted-foreground">Carregando conta…</span>;
  if (!user)
    return (
      <Button asChild variant="outline">
        <Link to="/auth">Entrar / criar conta</Link>
      </Button>
    );
  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="truncate text-xs text-muted-foreground">{user.email}</span>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => void signOut()}
        title="Sair da conta"
        aria-label="Sair da conta"
      >
        <LogOut />
      </Button>
    </div>
  );
}
export function TrialNotice() {
  const { user } = useStudent();
  const fetchAccount = useServerFn(getStudyAccount);
  const { data, error } = useQuery({
    queryKey: ["study-account", user?.id],
    queryFn: () => fetchAccount(),
    enabled: Boolean(user),
    staleTime: 0,
  });
  if (!user)
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-3 text-sm">
        <span>30 dias grátis por aluno · sem cartão</span>
        <Link to="/auth" className="text-primary">
          Criar conta →
        </Link>
      </div>
    );
  if (error)
    return (
      <p className="border-b border-border px-6 py-3 text-sm text-destructive">
        Não foi possível consultar seu período grátis.
      </p>
    );
  if (!data) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-6 py-3 text-xs text-muted-foreground">
      <span className="flex items-center gap-2">
        <Clock3 className="size-4 text-primary" />
        {data.active
          ? `${data.daysLeft} dias grátis restantes · até ${new Date(data.endsAt).toLocaleDateString("pt-BR")}`
          : "Período grátis encerrado · nenhuma cobrança automática"}
      </span>
      <span>
        {data.active ? (
          `${data.remaining} atividades disponíveis hoje`
        ) : (
          <Link to="/planos" className="text-primary">
            Ver planos
          </Link>
        )}
      </span>
    </div>
  );
}
