package com.ticketnest.api.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import jakarta.annotation.PostConstruct;
import jakarta.mail.internet.MimeMessage;
import java.io.ByteArrayOutputStream;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

@Slf4j
@Service
@RequiredArgsConstructor
public class MailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from:noreply@ticketnest.local}")
    private String fromAddress;

    @Value("${app.mail.sender-name:TicketNest}")
    private String senderName;

    @Value("${app.mail.enabled:false}")
    private boolean mailEnabled;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${spring.mail.port:587}")
    private int mailPort;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @PostConstruct
    void logMailConfiguration() {
        log.info(
                "MailService initialized: enabled={}, host={}, port={}, usernamePresent={}, from={}",
                mailEnabled,
                mailHost,
                mailPort,
                mailUsername != null && !mailUsername.isBlank(),
                fromAddress);
    }

    @Async
    public void sendRegistrationConfirmation(
            String toEmail,
            String attendeeName,
            String eventName,
            String eventSlug,
            String eventDate,
            String eventTime,
            String locationSummary,
            String meetingLink,
            String ticketName,
            String registrationCode) {
        String safeName = esc(attendeeName);
        String safeEvent = esc(eventName);
        String safeTicket = esc(ticketName);
        String safeCode = esc(registrationCode);
        String safeDate = esc(eventDate);
        String safeTime = esc(eventTime);
        String safeLocation = esc(locationSummary);

        String meetingRow = (meetingLink != null && !meetingLink.isBlank())
                ? String.format("<tr><td style=\"padding:6px 0;color:#64748b;\">Joining Link</td><td style=\"padding:6px 0;font-weight:600;\"><a href=\"%s\">%s</a></td></tr>",
                        esc(meetingLink), esc(meetingLink))
                : "";

        String html = """
                <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
                  <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:28px;">
                    <p style="margin:0 0 8px;font-size:12px;font-weight:600;letter-spacing:.06em;color:#4f46e5;">EVENT REGISTRATION CONFIRMATION</p>
                    <h1 style="margin:0 0 12px;font-size:22px;">You're registered, %s</h1>
                    <p style="margin:0 0 20px;color:#475569;line-height:1.5;">Your pass for <b>%s</b> is confirmed. Keep this registration code handy for check-in.</p>
                    <div style="background:#f1f5f9;border-radius:10px;padding:14px 16px;margin-bottom:20px;text-align:center;">
                      <div style="font-size:11px;color:#64748b;letter-spacing:.08em;">REGISTRATION ID</div>
                      <div style="font-size:22px;font-weight:700;letter-spacing:.04em;color:#0f172a;margin-top:4px;">%s</div>
                    </div>
                    <table style="width:100%%;border-collapse:collapse;font-size:14px;margin-bottom:20px;">
                      <tr><td style="padding:6px 0;color:#64748b;">Ticket Category</td><td style="padding:6px 0;font-weight:600;">%s</td></tr>
                      <tr><td style="padding:6px 0;color:#64748b;">Date &amp; Time</td><td style="padding:6px 0;font-weight:600;">%s · %s</td></tr>
                      <tr><td style="padding:6px 0;color:#64748b;">Location</td><td style="padding:6px 0;font-weight:600;">%s</td></tr>
                      %s
                    </table>
                    <div style="text-align:center;padding:16px;border:1px dashed #cbd5e1;border-radius:10px;">
                      <img src="cid:ticket-qr" alt="Ticket QR Code" width="160" height="160" style="display:block;margin:0 auto 8px;"/>
                      <div style="font-size:12px;color:#64748b;">Show this QR code at event check-in</div>
                    </div>
                    <p style="margin:18px 0 0;font-size:12px;color:#94a3b8;text-align:center;">Sent by TicketNest Event Notifications</p>
                  </div>
                </div>
                """.formatted(safeName, safeEvent, safeCode, safeTicket, safeDate, safeTime, safeLocation, meetingRow);

        String plainText = """
                Hi %s,

                Your registration for %s is confirmed.

                Registration ID: %s
                Ticket Category: %s
                Date & Time: %s (%s)
                Location: %s%s

                Show your QR pass or Registration ID at event check-in.

                - TicketNest
                """.formatted(
                attendeeName,
                eventName,
                registrationCode,
                ticketName,
                eventDate,
                eventTime,
                locationSummary,
                (meetingLink != null && !meetingLink.isBlank()) ? "\nJoining Link: " + meetingLink : "");

        String qrPayload = "TICKETNEST:" + registrationCode + ":" + eventSlug;
        byte[] qrPng = generateQrPng(qrPayload);
        sendHtml(toEmail, "Registration Confirmed: " + eventName + " (" + registrationCode + ")", plainText, html, qrPng, "ticket-qr");
    }

    @Async
    public void sendRegistrationCancelled(
            String toEmail, String attendeeName, String eventName, String registrationCode) {
        String html = """
                <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f172a;">
                  <h2>Registration Cancelled</h2>
                  <p>Hi %s,</p>
                  <p>Your registration (<b>%s</b>) for <b>%s</b> has been cancelled and your seat has been released.</p>
                  <p style="color:#64748b;font-size:13px;">If this was unexpected, please contact the event organizer.</p>
                </div>
                """.formatted(esc(attendeeName), esc(registrationCode), esc(eventName));
        String plain = "Hi " + attendeeName + ",\n\nYour registration (" + registrationCode + ") for " + eventName
                + " has been cancelled and your seat has been released.\n\n- TicketNest";
        sendHtml(toEmail, "Registration Cancelled: " + eventName, plain, html, null, null);
    }

    @Async
    public void sendEventCancelled(String toEmail, String attendeeName, String eventName, String registrationCode) {
        String html = """
                <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f172a;">
                  <h2>Event Cancelled: %s</h2>
                  <p>Hi %s,</p>
                  <p>The organizer has cancelled <b>%s</b>. Your pass (<b>%s</b>) is no longer active.</p>
                </div>
                """.formatted(esc(eventName), esc(attendeeName), esc(eventName), esc(registrationCode));
        String plain = "Hi " + attendeeName + ",\n\nThe organizer has cancelled " + eventName
                + ". Your pass (" + registrationCode + ") is no longer active.\n\n- TicketNest";
        sendHtml(toEmail, "Event Cancelled: " + eventName, plain, html, null, null);
    }

    @Async
    public void sendOrganizationWelcome(String toEmail, String fullName, String organizationName) {
        String html = """
                <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f172a;">
                  <h2>Welcome to TicketNest, %s</h2>
                  <p>Your organization workspace <b>%s</b> is ready.</p>
                  <p>You can now create events, customize landing pages, add ticket categories, and track live registrations.</p>
                </div>
                """.formatted(esc(fullName), esc(organizationName));
        String plain = "Hi " + fullName + ",\n\nYour organization workspace " + organizationName
                + " is ready on TicketNest.\n\n- TicketNest";
        sendHtml(toEmail, "Welcome to TicketNest: " + organizationName, plain, html, null, null);
    }

    @Async
    public void sendStaffInvite(String toEmail, String fullName, String organizationName, String role) {
        String html = """
                <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f172a;">
                  <h2>You've been added to %s</h2>
                  <p>Hi %s,</p>
                  <p>You were added as <b>%s</b> in the <b>%s</b> workspace on TicketNest. Sign in with your email and temporary password provided by your admin.</p>
                </div>
                """.formatted(esc(organizationName), esc(fullName), esc(role), esc(organizationName));
        String plain = "Hi " + fullName + ",\n\nYou were added as " + role + " in " + organizationName
                + " on TicketNest.\n\n- TicketNest";
        sendHtml(toEmail, "Workspace Access: " + organizationName, plain, html, null, null);
    }

    @Async
    public void sendPasswordReset(String toEmail, String rawToken) {
        String html = """
                <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f172a;">
                  <h2>TicketNest Password Reset</h2>
                  <p>Use this verification token to reset your password (valid for 30 minutes):</p>
                  <div style="background:#f1f5f9;padding:12px 16px;border-radius:8px;font-family:monospace;font-size:15px;font-weight:700;">%s</div>
                  <p style="color:#64748b;font-size:13px;margin-top:16px;">If you did not request this, you can safely ignore this email.</p>
                </div>
                """.formatted(esc(rawToken));
        String plain = "Use this verification token to reset your TicketNest password (valid for 30 minutes):\n\n"
                + rawToken + "\n\nIf you did not request this, you can safely ignore this email.";
        sendHtml(toEmail, "TicketNest Password Reset", plain, html, null, null);
    }

    private void sendHtml(
            String to, String subject, String plainText, String htmlBody, byte[] inlinePng, String contentId) {
        if (!mailEnabled) {
            log.info("SMTP disabled; skipping email to={} subject={}", to, subject);
            return;
        }
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(
                    message, MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED, "UTF-8");
            helper.setFrom(fromAddress, senderName);
            helper.setReplyTo(fromAddress, senderName);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(plainText, htmlBody);
            if (inlinePng != null && contentId != null) {
                helper.addInline(contentId, new ByteArrayResource(inlinePng), "image/png");
            }
            mailSender.send(message);
            log.info("Delivered email to={} subject={}", to, subject);
        } catch (Exception ex) {
            log.warn("Failed to deliver email to {}: {}", to, ex.getMessage(), ex);
        }
    }

    private static byte[] generateQrPng(String payload) {
        try {
            BitMatrix matrix = new QRCodeWriter().encode(payload, BarcodeFormat.QR_CODE, 220, 220);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(matrix, "PNG", out);
            return out.toByteArray();
        } catch (Exception ex) {
            log.warn("Could not generate QR PNG: {}", ex.getMessage());
            return null;
        }
    }

    private static String esc(String raw) {
        return HtmlUtils.htmlEscape(raw == null ? "" : raw);
    }
}
