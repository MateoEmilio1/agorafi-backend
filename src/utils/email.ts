import * as brevo from "@getbrevo/brevo";

const apiInstance = new brevo.TransactionalEmailsApi();
apiInstance.setApiKey(
  brevo.TransactionalEmailsApiApiKeys.apiKey,
  process.env.BREVO_API_KEY!
);

export const sendOtpEmail = async (toEmail: string, otp: string) => {
  const sendSmtpEmail = new brevo.SendSmtpEmail();

  sendSmtpEmail.subject = "Tu código OTP para ingresar";
  sendSmtpEmail.htmlContent = `
    <html>
      <body>
        <p>Hola 👋,</p>
        <p>Tu código OTP es: <strong>${otp}</strong></p>
        <p>Este código es válido por 5 minutos.</p>
        <br/>
        <p>Gracias por usar AGORAFI.</p>
      </body>
    </html>
  `;

  sendSmtpEmail.sender = {
    name: "GefaSistema",
    email: "mateoyastor60@gmail.com", // debe estar verificado en Brevo
  };

  sendSmtpEmail.to = [
    {
      email: toEmail,
      name: toEmail,
    },
  ];

  // Opcional: headers o parámetros dinámicos
  sendSmtpEmail.headers = { "X-Mail-Custom-ID": `otp-${Date.now()}` };

  try {
    const response = await apiInstance.sendTransacEmail(sendSmtpEmail);
    console.log("📬 Email enviado con éxito:", response);
  } catch (error) {
    console.error("❌ Error al enviar email con OTP:", error);
    throw new Error("No se pudo enviar el OTP por email.");
  }
};
