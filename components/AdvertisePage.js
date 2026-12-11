"use client";

import { useMemo, useState } from "react";
import {
  AD_GROUPS,
  AD_PRODUCTS,
  ADVERTISE_INTRO,
  BANNER_PRICE_NOTE,
  ESTIMATE_NOTE,
  LABEL_NOTE,
  SUCCESS_MESSAGE,
  buildMailto,
  buildQuote,
  dayStepOf,
  formatMnt,
  formatPrice,
  formatUsd,
  itemMeta,
  lineTotalMnt,
  lineUnitLabel,
  maxQuantityFor,
  normalizeQuantity,
  priceSpoken,
  productsInGroup,
  usdFromMnt,
} from "@/lib/adPricing";

const fieldClass =
  "mt-1.5 w-full min-h-11 border border-line bg-white px-3 text-base text-ink outline-none transition focus:border-accent";

function Price({ amount, className = "" }) {
  return (
    <span className={className} aria-label={priceSpoken(amount)}>
      {formatPrice(amount)}
    </span>
  );
}

function QuoteLines({ quote }) {
  if (!quote.lines.length) {
    return <p className="text-sm text-muted">Сонгосон зүйл алга.</p>;
  }

  return (
    <div className="min-w-0">
      <ul className="flex flex-col gap-2">
        {quote.lines.map((line) => (
          <li
            key={line.id}
            className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm"
          >
            <span className="min-w-0 text-ink-soft">
              {line.name}
              <span className="text-muted">
                {" "}
                · {line.quantity} {lineUnitLabel(line)}
              </span>
            </span>
            <Price amount={line.totalMnt} className="shrink-0 font-semibold text-ink" />
          </li>
        ))}
      </ul>
      <p className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t border-line pt-3">
        <span className="text-sm font-semibold text-ink">Нийт</span>
        <Price
          amount={quote.totalMnt}
          className="text-right font-display text-xl font-bold leading-tight text-ink"
        />
      </p>
    </div>
  );
}

function RateTable({ group }) {
  const items = productsInGroup(group.id);

  return (
    <section className="mt-6 min-w-0" aria-labelledby={`rates-${group.id}`}>
      <h2
        id={`rates-${group.id}`}
        className="font-display text-xl font-bold tracking-tight text-ink"
      >
        {group.title}
      </h2>
      {group.id === "web" ? (
        <p className="mt-1 text-sm leading-relaxed text-muted">{BANNER_PRICE_NOTE}</p>
      ) : null}
      <div className="mt-2 min-w-0 border border-line bg-surface">
        <table className="w-full table-fixed border-collapse text-left text-[13px] leading-snug sm:text-sm">
          <thead>
            <tr className="bg-paper/80 text-[11px] tracking-wide text-muted uppercase sm:text-xs">
              <th scope="col" className="w-[30%] px-2 py-2 font-semibold sm:px-3">
                Байршил
              </th>
              <th scope="col" className="w-[26%] px-1 py-2 font-semibold sm:px-2">
                Хэмжээ
              </th>
              <th scope="col" className="w-[16%] px-1 py-2 font-semibold sm:px-2">
                Хугацаа
              </th>
              <th
                scope="col"
                className="w-[28%] px-2 py-2 text-right font-semibold sm:px-3"
              >
                Үнэ
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t border-line/80">
                <th scope="row" className="px-2 py-2.5 text-left align-top font-medium text-ink sm:px-3">
                  {item.name}
                  {item.detail ? (
                    <span className="mt-0.5 block text-[11px] font-normal text-muted">
                      {item.detail}
                    </span>
                  ) : null}
                </th>
                <td className="whitespace-nowrap px-1 py-2.5 align-top text-[12px] text-ink-soft sm:px-2 sm:text-sm">
                  {item.size}
                </td>
                <td className="px-1 py-2.5 align-top text-[12px] break-words text-ink-soft sm:px-2 sm:text-sm">
                  {item.period}
                </td>
                <td
                  aria-label={priceSpoken(item.priceMnt)}
                  className="px-2 py-2.5 text-right align-top text-[12px] font-semibold text-ink sm:px-3 sm:text-sm"
                >
                  <span className="block whitespace-nowrap" aria-hidden="true">
                    {formatMnt(item.priceMnt)}
                  </span>
                  <span
                    className="mt-0.5 block whitespace-nowrap text-[11px] font-normal text-muted sm:text-xs"
                    aria-hidden="true"
                  >
                    (~{formatUsd(usdFromMnt(item.priceMnt))})
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function adjustQuantity(current, item, direction) {
  const step = dayStepOf(item);
  const base = normalizeQuantity(current, item);
  return normalizeQuantity(base + direction * step, item);
}

function QuantityControl({ item, quantity, onQuantity }) {
  const step = dayStepOf(item);
  const stepped = step > 1;
  const label = stepped ? "Хоног" : item.billing === "day" ? "Өдөр" : "Тоо";
  const unit = stepped ? "хоног" : item.billing === "day" ? "өдөр" : "тоо";
  const name =
    item.size && item.size !== "—" ? `${item.name} ${item.size}` : item.name;
  const normalized = normalizeQuantity(quantity, item);
  const atMin = normalized <= step;
  const atMax = normalized >= maxQuantityFor(item);

  const input = (
    <input
      type="number"
      inputMode="numeric"
      min={step}
      max={maxQuantityFor(item)}
      step={step}
      value={quantity}
      aria-label={`${name} ${unit}`}
      onChange={(event) => {
        const raw = event.target.value;
        if (raw === "") {
          onQuantity("");
          return;
        }
        if (stepped) {
          onQuantity(raw.replace(/\D/g, "").slice(0, 3));
          return;
        }
        onQuantity(normalizeQuantity(raw, item));
      }}
      onBlur={() => onQuantity(normalizeQuantity(quantity, item))}
      className={
        stepped
          ? "h-11 w-16 -ml-px border border-line bg-white px-2 text-center text-base text-ink outline-none [appearance:textfield] focus:border-accent [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          : "h-11 w-[4.75rem] border border-line bg-white px-2 text-base text-ink outline-none focus:border-accent"
      }
    />
  );

  if (!stepped) {
    return (
      <label className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
        <span>{label}</span>
        {input}
      </label>
    );
  }

  const buttonClass =
    "inline-flex h-11 w-11 items-center justify-center border border-line bg-white text-lg leading-none text-ink transition hover:bg-paper disabled:opacity-40";

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
      <span>{label}</span>
      <div className="inline-flex items-center">
        <button
          type="button"
          className={buttonClass}
          aria-label={`${name} 10 хоногоор хасах`}
          disabled={atMin}
          onClick={() => onQuantity(adjustQuantity(quantity, item, -1))}
        >
          −
        </button>
        {input}
        <button
          type="button"
          className={`${buttonClass} -ml-px`}
          aria-label={`${name} 10 хоногоор нэмэх`}
          disabled={atMax}
          onClick={() => onQuantity(adjustQuantity(quantity, item, 1))}
        >
          +
        </button>
      </div>
    </div>
  );
}

function emptyContact() {
  return {
    name: "",
    organization: "",
    email: "",
    phone: "",
    web: "",
    startDate: "",
    materials: "",
    note: "",
  };
}

export default function AdvertisePage() {
  const [checked, setChecked] = useState({});
  const [quantities, setQuantities] = useState({});
  const [contact, setContact] = useState(emptyContact);
  const [companyFax, setCompanyFax] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("editing");
  const [submitted, setSubmitted] = useState(null);
  const [ratesOpen, setRatesOpen] = useState(false);

  const selection = useMemo(() => {
    return AD_PRODUCTS.filter((item) => checked[item.id]).map((item) => ({
      id: item.id,
      quantity: normalizeQuantity(quantities[item.id], item),
    }));
  }, [checked, quantities]);

  const quote = selection.length
    ? buildQuote(selection)
    : { ok: true, lines: [], totalMnt: 0, totalUsd: 0 };

  const setField = (key) => (event) => {
    setContact((current) => ({ ...current, [key]: event.target.value }));
  };

  const toggle = (id) => {
    setChecked((current) => ({ ...current, [id]: !current[id] }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!quote.ok || quote.lines.length === 0) {
      setError(quote.error || "Дор хаяж нэг байршил сонгоно уу.");
      return;
    }

    const payload = {
      ...contact,
      items: selection,
      company_fax: companyFax,
    };

    setPending(true);
    setError("");

    try {
      const res = await fetch("/api/advertise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 400) {
        setError(data.error || "Хүсэлтээ шалгана уу.");
        return;
      }

      const snapshot = { contact: { ...contact }, quote };
      setSubmitted(snapshot);

      if (!res.ok) {
        setStatus("fallback");
        return;
      }

      setStatus("success");
    } catch {
      setSubmitted({ contact: { ...contact }, quote });
      setStatus("fallback");
    } finally {
      setPending(false);
    }
  };

  return (
    <article className="mx-auto w-full min-w-0 max-w-3xl px-4 py-8 [overflow-anchor:none] sm:py-12">
      <header className="border-b border-line pb-4">
        <h1 className="font-display text-[1.65rem] font-bold leading-tight tracking-tight text-ink sm:text-4xl">
          Зар сурталчилгаа байршуулах
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-pretty text-ink-soft sm:text-[15px]">
          {ADVERTISE_INTRO}
        </p>
      </header>

      <div className="mt-6">
        <button
          type="button"
          id="rate-toggle"
          aria-expanded={ratesOpen}
          aria-controls="rate-panel"
          onClick={() => setRatesOpen((open) => !open)}
          className="inline-flex min-h-11 w-full items-center justify-center bg-ink px-4 text-sm font-semibold text-white transition hover:bg-ink-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:w-auto sm:min-w-56"
        >
          <span className="inline-block min-w-44 text-center">
            {ratesOpen ? "Үнийн санал хаах" : "Үнийн санал харах"}
          </span>
        </button>
      </div>

      <div
        id="rate-panel"
        role="region"
        aria-labelledby="rate-toggle"
        hidden={!ratesOpen}
        className="min-w-0 [overflow-anchor:none]"
      >
      {ratesOpen ? (
      <>
      {AD_GROUPS.map((group) => (
        <RateTable key={group.id} group={group} />
      ))}

      <section className="mt-8 min-w-0" aria-labelledby="quote-heading">
        <h2
          id="quote-heading"
          className="font-display text-xl font-bold tracking-tight text-ink"
        >
          Тооцоо
        </h2>

        <div className="mt-3 border border-line bg-surface">
          {AD_GROUPS.map((group) => (
            <div key={group.id} className="border-b border-line last:border-b-0">
              <h3 className="bg-paper/70 px-3 py-2 text-xs font-semibold tracking-wide text-muted uppercase">
                {group.title}
              </h3>
              <ul>
                {productsInGroup(group.id).map((item) => {
                  const on = Boolean(checked[item.id]);
                  const step = dayStepOf(item);
                  const quantity = quantities[item.id] ?? step;
                  const lineTotal = lineTotalMnt(item, normalizeQuantity(quantity, item));
                  return (
                    <li key={item.id} className="border-t border-line/70 px-2 py-1 sm:px-3">
                      <div className="flex items-start gap-1">
                        <label className="inline-flex h-11 w-11 shrink-0 items-center justify-center">
                          <input
                            type="checkbox"
                            className="h-5 w-5 accent-accent"
                            checked={on}
                            onChange={() => toggle(item.id)}
                            aria-label={
                              item.size && item.size !== "—"
                                ? `${item.name} ${item.size}`
                                : `${item.name} ${item.period}`
                            }
                          />
                        </label>
                        <div className="min-w-0 flex-1 py-2">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                            <span className="font-semibold text-ink">{item.name}</span>
                            {on ? (
                              <Price
                                amount={lineTotal}
                                className="text-sm font-semibold text-ink"
                              />
                            ) : null}
                          </div>
                          <p className="text-xs leading-relaxed text-muted">
                            {itemMeta(item)} ·{" "}
                            <Price amount={item.priceMnt} />
                          </p>
                          {on ? (
                            <QuantityControl
                              item={item}
                              quantity={quantity}
                              onQuantity={(value) =>
                                setQuantities((current) => ({
                                  ...current,
                                  [item.id]: value,
                                }))
                              }
                            />
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        <div
          id="ad-total"
          className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border border-line bg-paper px-3 py-3"
          aria-live="polite"
        >
          <span className="text-sm font-semibold tracking-wide text-muted uppercase">
            Нийт
          </span>
          <Price
            amount={quote.ok ? quote.totalMnt : 0}
            className="max-w-full text-right font-display text-2xl font-bold leading-tight text-ink"
          />
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted">{ESTIMATE_NOTE}</p>
        <p className="mt-1 text-sm leading-relaxed text-muted">{LABEL_NOTE}</p>
      </section>
      </>
      ) : null}
      </div>

      <section className="mt-8 min-w-0" aria-labelledby="request-heading">
        <h2
          id="request-heading"
          className="font-display text-xl font-bold tracking-tight text-ink"
        >
          Хүсэлт
        </h2>

        {status === "success" && submitted ? (
          <div role="status" className="mt-3 border border-line bg-surface px-4 py-4">
            <p className="text-base font-semibold leading-relaxed text-ink">
              {SUCCESS_MESSAGE}
            </p>
            <div className="mt-4">
              <QuoteLines quote={submitted.quote} />
            </div>
          </div>
        ) : null}

        {status === "fallback" && submitted ? (
          <div role="status" className="mt-3 border border-line bg-surface px-4 py-4">
            <p className="text-sm leading-relaxed text-ink-soft">
              Имэйл илгээх тохиргоо одоогоор идэвхгүй байна. Доорх холбоосоор хүсэлтээ илгээнэ үү.
            </p>
            <a
              href={buildMailto(submitted.contact, submitted.quote)}
              className="mt-3 inline-flex min-h-11 items-center justify-center bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Имэйлээр илгээх
            </a>
            <div className="mt-4">
              <QuoteLines quote={submitted.quote} />
            </div>
          </div>
        ) : null}

        {status === "editing" ? (
          <form onSubmit={onSubmit} className="relative mt-3 border border-line bg-surface p-4 sm:p-5">
            <div
              aria-hidden="true"
              className="absolute h-px w-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]"
            >
              <label>
                Факс
                <input
                  type="text"
                  name="company_fax"
                  tabIndex={-1}
                  autoComplete="off"
                  value={companyFax}
                  onChange={(event) => setCompanyFax(event.target.value)}
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-ink-soft">
                Нэр
                <input
                  required
                  name="name"
                  autoComplete="name"
                  maxLength={80}
                  value={contact.name}
                  onChange={setField("name")}
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-medium text-ink-soft">
                Байгууллага
                <input
                  required
                  name="organization"
                  autoComplete="organization"
                  maxLength={120}
                  value={contact.organization}
                  onChange={setField("organization")}
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-medium text-ink-soft">
                Имэйл
                <input
                  required
                  type="email"
                  name="email"
                  autoComplete="email"
                  maxLength={120}
                  value={contact.email}
                  onChange={setField("email")}
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-medium text-ink-soft">
                Утас
                <input
                  required
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  maxLength={40}
                  value={contact.phone}
                  onChange={setField("phone")}
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-medium text-ink-soft sm:col-span-2">
                Вэб / сошиал
                <span className="ml-2 font-normal text-muted">заавал биш</span>
                <input
                  name="web"
                  autoComplete="url"
                  maxLength={200}
                  value={contact.web}
                  onChange={setField("web")}
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-medium text-ink-soft">
                Эхлэх огноо
                <input
                  required
                  type="date"
                  name="startDate"
                  value={contact.startDate}
                  onChange={setField("startDate")}
                  className={fieldClass}
                />
              </label>
              <fieldset className="min-w-0">
                <legend className="text-sm font-medium text-ink-soft">Бэлэн материал</legend>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <label className="inline-flex min-h-11 items-center gap-2 border border-line bg-white px-3 text-sm text-ink">
                    <input
                      required
                      type="radio"
                      name="materials"
                      value="yes"
                      checked={contact.materials === "yes"}
                      onChange={setField("materials")}
                      className="h-4 w-4 accent-accent"
                    />
                    Байгаа
                  </label>
                  <label className="inline-flex min-h-11 items-center gap-2 border border-line bg-white px-3 text-sm text-ink">
                    <input
                      type="radio"
                      name="materials"
                      value="no"
                      checked={contact.materials === "no"}
                      onChange={setField("materials")}
                      className="h-4 w-4 accent-accent"
                    />
                    Байхгүй
                  </label>
                </div>
              </fieldset>
              <label className="block text-sm font-medium text-ink-soft sm:col-span-2">
                Тэмдэглэл
                <span className="ml-2 font-normal text-muted">заавал биш</span>
                <textarea
                  name="note"
                  rows={3}
                  maxLength={2000}
                  value={contact.note}
                  onChange={setField("note")}
                  className={`${fieldClass} min-h-24 py-2`}
                />
              </label>
            </div>

            <div className="mt-4 border border-line bg-white px-3 py-3">
              <h3 className="text-sm font-semibold text-ink">Сонгосон</h3>
              <div className="mt-2">
                {quote.ok ? (
                  <QuoteLines quote={quote} />
                ) : (
                  <p className="text-sm text-muted">{quote.error}</p>
                )}
              </div>
            </div>

            {error ? (
              <p role="alert" className="mt-3 text-sm text-accent">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={pending || !quote.ok || quote.lines.length === 0}
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-deep disabled:opacity-60 sm:w-auto"
            >
              {pending ? "Илгээж байна" : "Хүсэлт илгээх"}
            </button>
          </form>
        ) : null}
      </section>
    </article>
  );
}
