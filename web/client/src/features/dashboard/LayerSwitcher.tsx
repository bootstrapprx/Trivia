import { layerMeta } from "@/app/layers";
import { layerMinQuestions, layerPassPercent } from "@shared/learningLayers";
import { type LearningLayer } from "@/app/types";

export function LayerSwitcher({
  value,
  onChange,
  unlocked = ["trivia"],
  readiness = { "180": 0, trivia: 0, "360": 0 },
}: {
  value: LearningLayer;
  onChange: (value: LearningLayer) => void;
  unlocked?: LearningLayer[];
  readiness?: Record<LearningLayer, number>;
}) {
  return (
    <section className="layer-switcher">
      <div className="layer-switcher-head">
        <span className="new-kicker">SUA JORNADA TRIVIA</span>
        <small>
          Avaliações completas · {layerMinQuestions}+ questões · avanço aos{" "}
          {layerPassPercent}%
        </small>
      </div>
      <div className="layer-tabs">
        {(["trivia", "180", "360"] as LearningLayer[]).map((key, index) => (
          <button
            key={key}
            className={`${value === key ? "active" : ""} layer-${layerMeta[key].accent}`}
            disabled={!unlocked.includes(key)}
            onClick={() => onChange(key)}
          >
            <span className="layer-number">0{index + 1}</span>
            <span>
              <b>{layerMeta[key].label}</b>
              <small>
                {unlocked.includes(key)
                  ? key === "trivia"
                    ? "Base"
                    : key === "180"
                      ? "Prática"
                      : "Aprovação"
                  : "Bloqueada · conclua a anterior"}
              </small>
            </span>
          </button>
        ))}
      </div>
      <div className="layer-readiness">
        {(["trivia", "180", "360"] as LearningLayer[]).map(key => (
          <span key={key}>
            <b>{layerMeta[key].label}</b>
            <i>
              <em style={{ width: `${readiness[key] || 0}%` }} />
            </i>
            <small>{readiness[key] || 0}%</small>
          </span>
        ))}
      </div>
    </section>
  );
}
