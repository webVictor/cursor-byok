import { useEffect, useState } from "react";
import { api, pluginText, type VisionSettings } from "../../shared/api";
import { useI18n } from "../../i18n/store";
import { useAppStore } from "../../shared/store/appStore";
import { ModelSelect, type ModelSelectOption } from "../../shared/ui/ModelSelect";
import { Select } from "../../shared/ui/Select";
import { Button } from "../../shared/ui/Button";
import { TitledCard } from "../../shared/ui/TitledCard";
import { useMessage } from "../../shared/ui/message";
import { modelProviderName } from "../../shared/utils/modelProvider";
import { providerIcon } from "../../shared/ui/icons";
import styles from "./CommitSettingsCard.module.scss";

export function VisionSettingsCard() {
  const { models, plugins } = useAppStore();
  const { locale } = useI18n();
  const message = useMessage();
  const [saved, setSaved] = useState<VisionSettings | null>(null);
  const [draft, setDraft] = useState<VisionSettings | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    api.visionSettings().then(
      (value) => { if (active) setSaved(value); },
      (error) => { if (active) message(String(error)); },
    );
    return () => { active = false; };
  }, [message]);

  const readers = [
    { value: "cursor", label: t("Cursor 原生识图") },
    { value: "model", label: t("指定视觉模型") },
  ];

  const options: ModelSelectOption[] = models
    .filter((m) => m.supports_images)
    .map((m) => ({
      value: m.model_hash,
      group: modelProviderName(m),
      label: m.display_name || m.model_id,
      icon: providerIcon,
    }));
  for (const plugin of plugins) {
    for (const provider of plugin.providers.filter((p) => p.configured)) {
      for (const model of provider.models.filter((m) => m.enabled && m.images)) {
        options.push({
          value: model.id,
          label: model.displayName,
          group: pluginText(provider.displayName, locale) || plugin.name,
          iconSrc: model.icon || undefined,
        });
      }
    }
  }

  const canSave =
    draft && (draft.mode === "cursor" || options.some((o) => o.value === draft.model_id));

  async function save() {
    if (!draft) return;
    setSaving(true);
    try {
      setSaved(await api.setVisionSettings(draft));
      setDraft(null);
      message(t("图片识别设置已保存"));
    } catch (error) {
      message(String(error));
    } finally {
      setSaving(false);
    }
  }

  const label =
    saved?.mode === "model"
      ? options.find((o) => o.value === saved.model_id)?.label || saved.model_id
      : readers[0].label;

  return (
    <TitledCard
      title={t("图片识别")}
      action={
        draft ? (
          <div className={styles.actionGroup}>
            <Button size="small" disabled={saving} onClick={() => setDraft(null)}>
              {t("取消")}
            </Button>
            <Button size="small" variant="primary" disabled={!canSave || saving} onClick={() => void save()}>
              {t("保存")}
            </Button>
          </div>
        ) : (
          <button className={styles.textButton} disabled={!saved} onClick={() => setDraft(saved)}>
            {t("编辑")}
          </button>
        )
      }
    >
      <div className={styles.content}>
        <div className={styles.row}>
          <div className={styles.details}>
            <strong>{t("识图方式")}</strong>
            <small>
              {t("主模型能识图时直接使用原图。纯文本模型默认由 Cursor 识图，也可指定视觉模型。")}
            </small>
          </div>
          {!draft && <span className={styles.value}>{saved ? label : t("加载中…")}</span>}
        </div>
        {draft && (
          <>
            <Select
              ariaLabel={t("识图方式")}
              options={readers}
              value={draft.mode}
              disabled={saving}
              onChange={(mode) =>
                setDraft(mode === "model" ? { mode, model_id: "" } : { mode: "cursor" })
              }
            />
            {draft.mode === "model" && (
              <ModelSelect
                mode="single"
                label={t("指定视觉模型")}
                options={options}
                value={draft.model_id}
                disabled={saving}
                onChange={(model_id) => setDraft({ mode: "model", model_id })}
              />
            )}
          </>
        )}
      </div>
    </TitledCard>
  );
}
