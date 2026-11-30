import { useEffect, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import {
  Check,
  FileText,
  Plus,
} from "lucide-react";
import { type LearningLayer } from "@/app/types";
import { PageHeader } from "@/components/PageHeader";

export function CalendarView({ layer }: { layer: LearningLayer }) {
  const { user } = useAuth();
  const [selected, setSelected] = useState(() => new Date().getDate());
  const [newTitle, setNewTitle] = useState("");
  const [minutes, setMinutes] = useState(25);
  const [activityType, setActivityType] = useState<
    "aula" | "revisao" | "questoes"
  >("aula");
  const [moduleId, setModuleId] = useState<number | undefined>();
  const [editingId, setEditingId] = useState<number | null>(null);
  const goals = trpc.goals.list.useQuery({ layer }, { enabled: Boolean(user) });
  const track = trpc.content.primaryTrack.useQuery({ layer });
  const trackModules = track.data?.modules || [];
  useEffect(() => {
    setModuleId(undefined);
    setActivityType("aula");
    setEditingId(null);
    setNewTitle("");
    setMinutes(25);
  }, [layer]);
  const resetForm = () => {
    setNewTitle("");
    setModuleId(undefined);
    setActivityType("aula");
    setMinutes(25);
    setEditingId(null);
  };
  const add = trpc.goals.add.useMutation({
    onSuccess: () => {
      goals.refetch();
      resetForm();
    },
  });
  const update = trpc.goals.update.useMutation({
    onSuccess: () => {
      goals.refetch();
      resetForm();
    },
  });
  const toggle = trpc.goals.toggle.useMutation({
    onSuccess: () => goals.refetch(),
  });
  const year = new Date().getFullYear();
  const month = String(new Date().getMonth() + 1).padStart(2, "0");
  const selectedDate = `${year}-${month}-${String(selected).padStart(2, "0")}`;
  const selectedGoals = (goals.data || []).filter(
    goal => goal.goalDate === selectedDate
  );
  const days = Array.from({ length: 30 }, (_, i) => i + 1);
  const typeLabel = (type: string) =>
    type === "revisao" ? "Revisão" : type === "questoes" ? "Questões" : "Aula";
  const beginEdit = (goal: any) => {
    setEditingId(goal.id);
    setNewTitle(goal.title);
    setMinutes(goal.minutes);
    setActivityType(goal.activityType || "aula");
    setModuleId(goal.moduleId || undefined);
  };
  const submit = () => {
    if (!newTitle.trim() || add.isPending || update.isPending) return;
    const input = {
      goalDate: selectedDate,
      title: newTitle.trim(),
      minutes,
      layer,
      moduleId,
      activityType,
    };
    if (editingId) update.mutate({ goalId: editingId, ...input });
    else add.mutate(input);
  };
  return (
    <div className="new-page">
      <PageHeader
        kicker="CALENDÁRIO DE ESTUDOS"
        title="Planeje para não depender da memória."
        description="Defina uma pequena meta por dia, edite o plano quando a semana mudar e acompanhe o que já virou hábito."
      />
      <div className="calendar-layout">
        <section className="calendar-panel">
          <div className="calendar-title">
            <div>
              <span className="new-kicker">
                {new Date()
                  .toLocaleDateString("pt-BR", { month: "long" })
                  .toUpperCase()}{" "}
                {year}
              </span>
              <h2>Metas da semana</h2>
            </div>
            <div>
              <button>‹</button>
              <button>›</button>
            </div>
          </div>
          <div className="calendar-week">
            {["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"].map(day => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="calendar-grid">
            {days.map(day => {
              const date = `${year}-${month}-${String(day).padStart(2, "0")}`;
              const dayGoals = (goals.data || []).filter(
                goal => goal.goalDate === date
              );
              return (
                <button
                  key={day}
                  className={`${day === selected ? "selected" : ""} ${dayGoals.some(goal => goal.completed) ? "done" : ""}`}
                  onClick={() => setSelected(day)}
                >
                  {day}
                  <i />
                </button>
              );
            })}
          </div>
          <div className="calendar-legend">
            <span>
              <i className="legend-done" /> meta concluída
            </span>
            <span>
              <i className="legend-open" /> meta planejada
            </span>
          </div>
        </section>
        <aside className="day-plan">
          <span className="route-label">
            <span /> {selectedDate.split("-").reverse().join("/")}
          </span>
          <h2>
            {selectedGoals.length
              ? `${selectedGoals.reduce((sum, goal) => sum + goal.minutes, 0)} minutos planejados.`
              : "Um pequeno passo hoje."}
          </h2>
          <p>
            {selectedGoals.length
              ? "Marque as metas concluídas para alimentar seu progresso e XP."
              : "Cadastre uma meta para que ela apareça no painel principal."}
          </p>
          {selectedGoals.map(goal => (
            <label
              key={goal.id}
              className={goal.completed ? "goal-complete" : ""}
            >
              <input
                type="checkbox"
                checked={Boolean(goal.completed)}
                onChange={() => toggle.mutate({ goalId: goal.id })}
              />
              <span>
                <b>{goal.title}</b>
                {goal.moduleTitle && (
                  <small className="goal-module-tag">{goal.moduleTitle}</small>
                )}
                <small className="goal-type-tag">
                  {typeLabel(goal.activityType)} · {goal.minutes} min
                </small>
              </span>
              <button
                className="goal-edit"
                type="button"
                onClick={() => beginEdit(goal)}
                aria-label={`Editar ${goal.title}`}
              >
                <FileText size={13} />
              </button>
            </label>
          ))}
          <div className="goal-form-title">
            <span className="new-kicker">
              {editingId ? "EDITAR META" : "NOVA META"}
            </span>
            {editingId && <button onClick={resetForm}>Cancelar</button>}
          </div>
          <div className="goal-form-options">
            <label>
              Tipo
              <select
                value={activityType}
                onChange={e =>
                  setActivityType(
                    e.target.value as "aula" | "revisao" | "questoes"
                  )
                }
              >
                <option value="aula">Aula</option>
                <option value="revisao">Revisão</option>
                <option value="questoes">Questões</option>
              </select>
            </label>
            <label>
              Duração
              <input
                type="number"
                min={5}
                max={480}
                step={5}
                value={minutes}
                onChange={e =>
                  setMinutes(
                    Math.min(480, Math.max(5, Number(e.target.value) || 5))
                  )
                }
              />
              <small>min</small>
            </label>
          </div>
          <select
            className="goal-module"
            value={moduleId ?? ""}
            onChange={e =>
              setModuleId(e.target.value ? Number(e.target.value) : undefined)
            }
          >
            <option value="">Vincular a um módulo (opcional)</option>
            {trackModules.map(module => (
              <option key={module.id} value={module.id}>
                {module.title}
              </option>
            ))}
          </select>
          <div className="goal-add">
            <input
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              onKeyDown={e => e.key === "Enter" && submit()}
              placeholder={
                editingId ? "Atualizar meta de estudo" : "Nova meta de estudo"
              }
            />
            <button
              aria-label={editingId ? "Salvar edição" : "Adicionar meta"}
              disabled={!newTitle.trim() || add.isPending || update.isPending}
              onClick={submit}
            >
              {editingId ? <Check size={15} /> : <Plus size={15} />}
            </button>
          </div>
          <button
            className="new-primary"
            disabled={!newTitle.trim() || add.isPending || update.isPending}
            onClick={submit}
          >
            {editingId
              ? update.isPending
                ? "Atualizando..."
                : "Atualizar meta"
              : add.isPending
                ? "Salvando..."
                : "Salvar meta"}{" "}
            <Check size={15} />
          </button>
        </aside>
      </div>
    </div>
  );
}
