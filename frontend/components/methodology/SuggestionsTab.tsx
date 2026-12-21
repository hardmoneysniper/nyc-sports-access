"use client";

import { useState, type FormEvent } from "react";

import { DropdownField } from "@/components/explore/MapMenuPanel";

const suggestionTypes = [
  "Missing facility",
  "Incorrect facility information",
  "Travel time correction",
  "New data source",
  "Website or map improvement",
  "Other",
].map(label => ({ label, value: label }));

const fieldStyle = {
  display: "block",
  width: "100%",
  marginTop: 10,
  padding: "12px 16px",
  background: "transparent",
  border: "1px solid #666",
  borderRadius: 5,
  color: "#fff",
  fontSize: 17,
  fontWeight: 400,
  lineHeight: 1.5,
};

export default function SuggestionsTab() {
  const [type, setType] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const sending = status === "sending";

  async function submitSuggestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || !type) return;
    const form = event.currentTarget;
    setStatus("sending");
    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(form),
      });
      if (!response.ok) {
        setStatus("error");
        return;
      }
      form.reset();
      setType(null);
      setStatus("success");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section style={{ maxWidth: 760 }}>
      <h1 style={{ fontSize: 48, fontWeight: 700, margin: 0 }}>Suggestion</h1>
      <p style={{ fontSize: 19, lineHeight: 1.6, margin: "20px 0 36px" }}>
        Know a court we missed? Spot a travel time that looks off? Share a correction,
        suggest a data source, or tell us how the map could work better for you.
      </p>
      <form
        action="https://formspree.io/f/mzegjgrg"
        method="post"
        onSubmit={submitSuggestion}
        onInput={() => setStatus("idle")}
        style={{ display: "grid", gap: 24, fontSize: 18, fontWeight: 700 }}
      >
        <div style={{ width: "min(100%, 280px)" }}>
          Suggestion type
          <div inert={sending} style={{ marginTop: 10, fontWeight: 400 }}>
            <DropdownField
              value={type}
              options={suggestionTypes}
              placeholder="Select a type"
              horizontalPadding={0}
              floatList
              onChange={(value) => {
                setType(value);
                setStatus("idle");
              }}
            />
          </div>
          <input type="hidden" name="Suggestion type" value={type ?? ""} />
        </div>
        <label>
          Leave your comment here
          <textarea name="body" readOnly={sending} required maxLength={1000} rows={6}
            style={{ ...fieldStyle, resize: "vertical" }} />
        </label>
        <button type="submit" className="statement-button" disabled={sending || !type} style={{ justifySelf: "start", paddingBlock: 10, ...(!type && { cursor: "not-allowed", opacity: 0.55 }) }}>
          {sending ? "Sending…" : "Submit"}
        </button>
        <p role="status" style={{ fontSize: 16, fontWeight: 400, margin: 0 }}>
          {status === "success" && "Thank you for sharing your suggestion."}
          {status === "error" && "We couldn’t confirm your submission. Please try again."}
        </p>
      </form>
    </section>
  );
}
