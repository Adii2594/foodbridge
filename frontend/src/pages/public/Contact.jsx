import { useState } from "react";
import { Mail, MapPin, Phone, Send } from "lucide-react";
import Field from "../../components/Field";
import Alert from "../../components/Alert";
import { contactService } from "../../services";
import { getErrorMessage } from "../../services/api";
import { isEmail } from "../../utils/format";

export default function Contact() {
  const [f, setF] = useState({ name: "", email: "", subject: "", message: "" });
  const [errors, setErrors] = useState({});
  const [state, setState] = useState({ sending: false, done: false, error: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (f.name.trim().length < 2) next.name = "Enter your name.";
    if (!isEmail(f.email.trim())) next.email = "Enter a valid email address.";
    if (f.subject.trim().length < 3) next.subject = "Add a subject.";
    if (f.message.trim().length < 10) next.message = "Write at least 10 characters.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setState({ sending: true, done: false, error: "" });
    try { await contactService.send(f); setF({ name: "", email: "", subject: "", message: "" }); setState({ sending: false, done: true, error: "" }); }
    catch (err) { setState({ sending: false, done: false, error: getErrorMessage(err) }); }
  }

  return (
    <>
      <section className="page-hero"><div className="container"><span className="eyebrow">Contact Us</span><h1>We'd love to hear from you.</h1><p>Questions about donating, registering your NGO or verification? Send us a message.</p></div></section>
      <section className="section">
        <div className="container contact">
          <form onSubmit={submit} noValidate className="card form">
            {state.done && <Alert tone="success">Thanks. Your message was sent and the team will get back to you.</Alert>}
            {state.error && <Alert tone="error">{state.error}</Alert>}
            <div className="form__row">
              <Field label="Your name" htmlFor="c-name" error={errors.name}><input id="c-name" value={f.name} onChange={set("name")} autoComplete="name" /></Field>
              <Field label="Email" htmlFor="c-email" error={errors.email}><input id="c-email" type="email" value={f.email} onChange={set("email")} autoComplete="email" /></Field>
            </div>
            <Field label="Subject" htmlFor="c-subject" error={errors.subject}><input id="c-subject" value={f.subject} onChange={set("subject")} /></Field>
            <Field label="Message" htmlFor="c-message" error={errors.message}><textarea id="c-message" rows={6} value={f.message} onChange={set("message")} /></Field>
            <button className="btn btn--primary" disabled={state.sending}><Send size={17} /> {state.sending ? "Sending…" : "Send message"}</button>
          </form>
          <aside className="contact__info">
            <h3>Reach us</h3>
            <p><Mail size={17} /> hello@foodbridge.example</p>
            <p><Phone size={17} /> +00 000 000 0000</p>
            <p><MapPin size={17} /> Your city, Your country</p>
            <p className="muted">These contact details are placeholders. Replace them with your own.</p>
          </aside>
        </div>
      </section>
    </>
  );
}
