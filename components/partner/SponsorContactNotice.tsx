// Replaces the online sponsor application form (retired Nov 2026).
// Sponsorship inquiries now go directly to the fair's inbox.
// The original form lives in components/partner/SponsorForm.tsx and can be restored.

export const SPONSOR_CONTACT_EMAIL = "wtsfair@gmail.com";

export const SPONSOR_EMAIL_SUBJECT = "WTSF Sponsorship Inquiry";

export default function SponsorContactNotice() {
  const subject = encodeURIComponent(SPONSOR_EMAIL_SUBJECT);
  return (
    <div
      className="p-7 sm:p-9"
      style={{ backgroundColor: "#FDFAF3", border: "1px solid #E8DFC8" }}
      role="region"
      aria-labelledby="sponsor-contact-heading"
    >
      <p
        id="sponsor-contact-heading"
        className="text-xl font-bold italic mb-3"
        style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#2C4A2E" }}
      >
        Sponsorship inquiries are now handled by email
      </p>
      <p className="text-sm leading-relaxed mb-6 max-w-xl" style={{ color: "#5C4A32" }}>
        The online sponsor application is closed. To sponsor the West Tennessee State Fair or ask
        about a custom package, email us with your business name, contact person, phone number and
        the package you&apos;re interested in. A fair representative will get back to you.
      </p>
      <a
        href={`mailto:${SPONSOR_CONTACT_EMAIL}?subject=${subject}`}
        className="inline-block px-6 py-3 text-sm font-bold tracking-wide uppercase"
        style={{ backgroundColor: "#2C4A2E", color: "#F5EDD4" }}
      >
        Email {SPONSOR_CONTACT_EMAIL}
      </a>
    </div>
  );
}
