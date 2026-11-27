import { describe, expect, it, vi, afterEach } from "vitest";

vi.mock("resend", () => ({
  Resend: vi.fn(() => ({ emails: { send: vi.fn() } })),
}));

import { Resend } from "resend";
import { POST, SPONSOR_FORM_CLOSED_MESSAGE } from "@/app/api/partner/sponsor/route";
import SponsorContactNotice, { SPONSOR_CONTACT_EMAIL } from "@/components/partner/SponsorContactNotice";

function req(body: unknown) {
  return new Request("https://wtsfair.com/api/partner/sponsor", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "1.2.3.4" },
    body: JSON.stringify(body),
  }) as unknown as Parameters<typeof POST>[0];
}

afterEach(() => {
  delete process.env.SPONSOR_FORM_ENABLED;
});

describe("sponsor form transition (Nov 2026)", () => {
  it("rejects submissions with 410 and points to the fair inbox, without touching Resend", async () => {
    process.env.RESEND_API_KEY = "test_dummy";
    const res = await POST(req({ businessName: "Test Co" }));
    expect(res.status).toBe(410);
    const json = await res.json();
    expect(json.error).toBe(SPONSOR_FORM_CLOSED_MESSAGE);
    expect(json.error).toContain("wtsfair@gmail.com");
    expect(Resend).not.toHaveBeenCalled();
  });

  it("contact notice links to wtsfair@gmail.com with a year-free subject", () => {
    expect(SPONSOR_CONTACT_EMAIL).toBe("wtsfair@gmail.com");
    const el = SponsorContactNotice();
    const html = JSON.stringify(el);
    expect(html).toContain("mailto:wtsfair@gmail.com?subject=WTSF%20Sponsorship%20Inquiry\"");
    expect(html).not.toMatch(/20[0-9]{2}/);
  });
});
