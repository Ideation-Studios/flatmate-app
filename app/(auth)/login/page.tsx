"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { DEMO_PASSWORD, DEMO_USERNAME, checkDemoLogin, safeNext, startSession } from "@/lib/auth";
import styles from "../auth.module.css";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkDemoLogin(username, password)) {
      setError(`That username or password is not right. The demo account is ${DEMO_USERNAME} and ${DEMO_PASSWORD}.`);
      return;
    }
    startSession();
    // Middleware sends people who have not done the questionnaire to /welcome.
    router.replace(safeNext(next, "/discover"));
    router.refresh();
  };

  return (
    <main className={styles.page}>
      <div className={styles.col}>
        <div className={`logo ${styles.brand}`}>
          flat<b>mate</b>
        </div>

        <div className={styles.hero}>
          <h1>
            Welcome <em>home</em>
          </h1>
          <p className="sub">Find a flat or a flatmate near you, then split the bills.</p>
        </div>

        <form onSubmit={submit} noValidate>
          <div className={styles.demo}>
            <div>
              Demo account <b>{DEMO_USERNAME}</b> / <b>{DEMO_PASSWORD}</b>
              <span>No real account needed</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setUsername(DEMO_USERNAME);
                setPassword(DEMO_PASSWORD);
                setError("");
              }}
            >
              Use demo
            </button>
          </div>

          <div className={styles.field}>
            <label htmlFor="username">Username</label>
            <input
              id="username"
              className="input"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              aria-invalid={!!error}
              aria-describedby={error ? "login-error" : undefined}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="password">Password</label>
            <div className={styles.pw}>
              <input
                id="password"
                className="input"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={!!error}
                aria-describedby={error ? "login-error" : undefined}
              />
              <button type="button" className={styles.eye} onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>
                {show ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
              </button>
            </div>
          </div>

          <p id="login-error" className="error" role="alert">
            {error}
          </p>

          <button className="btn block" type="submit">
            Log in
          </button>
        </form>

        <p className={`sub tiny ${styles.foot}`}>Prototype. Phone number sign in comes with the real launch.</p>
      </div>
    </main>
  );
}
