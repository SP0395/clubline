import { Fragment } from "react";
import { Confirm } from "@/components/Confirm";
import { deleteEntityAction, saveEntityAction } from "@/app/actions/records";
import type { EntityConfig } from "@/lib/entities";
import { toDateTimeInput } from "@/lib/format";
import { ImageField } from "@/components/ImageField";
import { buttonPrimary, Card, inputClass, TableShell } from "@/components/ui";

function FieldControl({
  field,
  value,
  teams,
  timezone,
}: {
  field: EntityConfig["fields"][number];
  value: unknown;
  teams: { id: string; name: string }[];
  timezone: string;
}) {
  if (field.type === "select") {
    const options = field.from === "teams" ? teams.map((team) => ({ value: team.id, label: team.name })) : field.options ?? [];
    return (
      <select name={field.name} required={field.required} defaultValue={String(value ?? field.defaultValue ?? options[0]?.value ?? "")} className={inputClass}>
        {field.from === "teams" && teams.length === 0 ? <option value="">Add a team first</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }
  if (field.type === "checkbox") {
    return (
      <label className="flex items-center gap-2 rounded-md border border-edge bg-ink px-3 py-2 text-[12px] text-moss">
        <input type="checkbox" name={field.name} defaultChecked={Boolean(value ?? field.defaultValue)} className="accent-volt" />
        {field.label}
      </label>
    );
  }
  if (field.type === "textarea") {
    return <textarea name={field.name} rows={3} defaultValue={String(value ?? "")} className={`${inputClass} resize-y`} placeholder={field.placeholder} />;
  }
  if (field.type === "datetime") {
    return <input type="datetime-local" name={field.name} required={field.required} defaultValue={value ? toDateTimeInput(String(value), timezone) : ""} className={inputClass} />;
  }
  if (field.type === "image") {
    return <ImageField name={field.name} defaultValue={String(value ?? "")} required={field.required} placeholder={field.placeholder} />;
  }
  return (
    <input
      type={field.type === "number" ? "number" : "text"}
      name={field.name}
      required={field.required}
      min={field.min}
      max={field.max}
      defaultValue={value === null || value === undefined ? String(field.defaultValue ?? "") : String(value)}
      placeholder={field.placeholder}
      className={inputClass}
    />
  );
}

export function RecordForm({
  config,
  values,
  teams,
  timezone,
}: {
  config: EntityConfig;
  values?: Record<string, unknown>;
  teams: { id: string; name: string }[];
  timezone: string;
}) {
  return (
    <form action={saveEntityAction} className="grid gap-2.5 sm:grid-cols-2">
      <input type="hidden" name="entity" value={config.key} />
      {values?.id ? <input type="hidden" name="id" value={String(values.id)} /> : null}
      {config.fields.map((field) => {
        const Wrapper = field.type === "image" ? "div" : "label";
        return (
        <Wrapper key={field.name} className={field.type === "textarea" ? "block sm:col-span-2" : "block"}>
          {field.type === "checkbox" ? null : (
            <span className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-moss">
              {field.label}
              {field.required ? " *" : ""}
            </span>
          )}
          <div className={field.type === "checkbox" ? "" : "mt-1"}>
            <FieldControl field={field} value={values?.[field.name]} teams={teams} timezone={timezone} />
          </div>
          {field.hint ? <span className="mt-0.5 block text-[9px] text-moss/70">{field.hint}</span> : null}
        </Wrapper>
        );
      })}
      <div className="sm:col-span-2">
        <button type="submit" className={`${buttonPrimary} w-full`}>
          {values?.id ? `Save ${config.singular}` : `Add ${config.singular}`}
        </button>
      </div>
    </form>
  );
}

export function RecordsPanel({
  config,
  rows,
  teams,
  timezone,
  saved,
  deleted,
  error,
  children,
}: {
  config: EntityConfig;
  rows: Record<string, unknown>[];
  teams: { id: string; name: string }[];
  timezone: string;
  saved?: boolean;
  deleted?: boolean;
  error?: string;
  children?: React.ReactNode;
}) {
  const teamName = (id: string) => teams.find((team) => team.id === id)?.name ?? "—";
  const helpers = { teamName, timezone };

  return (
    <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
      <div className="space-y-4">
        {saved ? <p className="rounded-md border border-mint/40 bg-mint/10 px-3 py-2 text-[12px] text-mint">{config.singular} saved.</p> : null}
        {deleted ? <p className="rounded-md border border-edge bg-panel px-3 py-2 text-[12px] text-moss">{config.singular} deleted.</p> : null}
        {error ? <p className="rounded-md border border-rose/40 bg-rose/10 px-3 py-2 text-[12px] text-rose">{error}</p> : null}

        <Card title={`${config.label} (${rows.length})`} subtitle={config.description} padded={false}>
          {rows.length === 0 ? (
            <p className="px-4 py-10 text-center text-[12px] text-moss">{config.emptyText}</p>
          ) : (
            <TableShell head={[...config.columns.map((column) => column.label), ""]} minWidth={560}>
              {rows.map((row) => (
                <Fragment key={String(row.id)}>
                  <tr className="border-b border-edge/60 align-top last:border-0">
                    {config.columns.map((column) => (
                      <td key={column.name} className="px-3 py-2.5 text-[12px] text-chalk">
                        {column.render ? column.render(row, helpers) : String(row[column.name] ?? "") || "—"}
                      </td>
                    ))}
                    <td className="px-3 py-2 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <details className="relative">
                          <summary className="cursor-pointer list-none rounded border border-edge px-2 py-1 text-[10px] text-moss hover:text-chalk">Edit</summary>
                          <div className="absolute right-0 z-30 mt-1 w-[min(92vw,560px)] rounded-lg border border-edge bg-ink-2 p-3 shadow-2xl">
                            <RecordForm config={config} values={row} teams={teams} timezone={timezone} />
                          </div>
                        </details>
                        <form action={deleteEntityAction}>
                          <input type="hidden" name="entity" value={config.key} />
                          <input type="hidden" name="id" value={String(row.id)} />
                          <Confirm message={`Delete this ${config.singular}?`} className="rounded border border-edge px-2 py-1 text-[10px] text-moss hover:border-rose/50 hover:text-rose">
                            Delete
                          </Confirm>
                        </form>
                      </div>
                    </td>
                  </tr>
                </Fragment>
              ))}
            </TableShell>
          )}
        </Card>
        {children}
      </div>

      <Card title={`Add ${config.singular}`} subtitle="Changes publish to the website instantly.">
        <RecordForm config={config} teams={teams} timezone={timezone} />
      </Card>
    </div>
  );
}
