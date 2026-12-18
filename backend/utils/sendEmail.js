const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;

if (env.smtp.host && env.smtp.user) {
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: { user: env.smtp.user, pass: env.smtp.pass },
  });
}

/**
 * Sends an email. When SMTP is not configured (e.g. local development) the
 * message is logged to the console instead of silently failing.
 */
const sendEmail = async ({ to, subject, html, text }) => {
  if (!transporter) {
    // eslint-disable-next-line no-console
    console.log('\n[email:console] ─────────────────────────────');
    // eslint-disable-next-line no-console
    console.log(`To: ${to}\nSubject: ${subject}\n${text || html}`);
    // eslint-disable-next-line no-console
    console.log('─────────────────────────────────────────────\n');
    return { delivered: false, logged: true };
  }
  const info = await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    html,
    text,
  });
  return { delivered: true, messageId: info.messageId };
};

module.exports = sendEmail;
