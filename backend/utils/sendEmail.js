import { Resend } from 'resend';

// Purpose: send one email through Resend. Callers pass the message; this file owns the API key and the from-address.
// Data source: process.env.RESEND_API_KEY and process.env.EMAIL_FROM. to, subject, and html come from the caller.
// Downstream: Resend's HTTPS API (emails.send). The caller reads { data, error } and decides the HTTP response.
// Why a helper: the test route and the later password-reset route should not each construct a client or repeat the env checks.
export const sendEmail = async ({ to, subject, html }) => {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;

    // Fail here with a plain message. A missing key would otherwise show up as an opaque 401 from Resend.
    if (!apiKey) {
        return { data: null, error: { message: 'RESEND_API_KEY is not set' } };
    }

    // Without a verified domain, this must be onboarding@resend.dev. Reading it from env keeps that rule out of the code.
    if (!from) {
        return { data: null, error: { message: 'EMAIL_FROM is not set' } };
    }

    if (!to || !subject || !html) {
        return { data: null, error: { message: 'to, subject, and html are required' } };
    }

    // One client per send. Volume here is a password reset, not a mail queue, so a shared client adds nothing.
    const resend = new Resend(apiKey);

    // Resend resolves with { data, error } instead of throwing for API failures (bad from-address, unverified recipient).
    const { data, error } = await resend.emails.send({
        from,
        to,
        subject,
        html,
    });

    return { data, error };
};
