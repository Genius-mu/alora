"use client";

import { useState } from "react";
import Reveal from "./Reveal";
import { units } from "@/lib/data";

// Front-end only: no backend in this concept. Hook onSubmit up to a real
// endpoint (email service, CRM, Supabase) for a client build.
export default function Inquiry() {
  const [sent, setSent] = useState(false);

  return (
    <section id="register" className="relative z-10 bg-ink px-5 py-28 text-sand md:px-10 md:py-36">
      <div className="mx-auto grid max-w-7xl gap-16 lg:grid-cols-2">
        <Reveal>
          <p className="eyebrow">Register interest</p>
          <h2 className="mt-5 font-display text-5xl leading-[1.02] md:text-7xl">
            Be first in line for <em className="text-clay">launch prices</em>
          </h2>
          <p className="mt-6 max-w-md leading-relaxed text-sand/65">
            Get the full brochure, floor plans and price list. You can also book a private viewing
            of the show apartment at the Creek Harbour sales gallery.
          </p>
        </Reveal>

        <Reveal delay={150}>
          {sent ? (
            <div className="flex h-full flex-col justify-center rounded-3xl border border-sand/15 p-10">
              <p className="font-display text-5xl">Thank you.</p>
              <p className="mt-4 text-sand/65">
                A sales advisor will reach out within one working day with the brochure and
                availability.
              </p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSent(true);
              }}
              className="grid gap-5 sm:grid-cols-2"
            >
              <Field label="Full name" name="name" required />
              <Field label="Email" name="email" type="email" required />
              <Field label="Phone / WhatsApp" name="phone" type="tel" />
              <label className="flex flex-col gap-2 text-sm">
                <span className="text-[0.65rem] uppercase tracking-[0.2em] text-sand/50">Residence</span>
                <select name="unit" className={inputCls}>
                  {units.map((u) => (
                    <option key={u.key} className="text-ink">
                      {u.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-2 text-sm sm:col-span-2">
                <span className="text-[0.65rem] uppercase tracking-[0.2em] text-sand/50">Message</span>
                <textarea name="message" rows={3} className={inputCls} placeholder="Viewing date, questions…" />
              </label>
              <button
                type="submit"
                className="mt-2 rounded-full bg-sand px-8 py-4 text-sm font-medium text-ink transition hover:bg-clay hover:text-white sm:col-span-2 sm:justify-self-start"
              >
                Send my request
              </button>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
}

const inputCls =
  "rounded-xl border border-sand/20 bg-transparent px-4 py-3 text-sand outline-none transition placeholder:text-sand/30 focus:border-sand";

function Field({
  label,
  name,
  type = "text",
  required,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="flex flex-col gap-2 text-sm">
      <span className="text-[0.65rem] uppercase tracking-[0.2em] text-sand/50">{label}</span>
      <input name={name} type={type} required={required} className={inputCls} />
    </label>
  );
}
