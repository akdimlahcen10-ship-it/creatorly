
"use client";

import { useState } from "react";
import { usePaddle } from "@/components/providers/paddle-provider";

const plans = [
  {
    code: "free",
    name: "Free",
    description: "Explore your creative potential.",
    price: "$0",
    period: "forever",
    credits: "2 credits",
    features: [
      "Access to creator tools",
      "2 generation credits",
      "Standard processing",
      "Basic support",
    ],
  },
  {
    code: "pro",
    name: "Pro",
    description: "For creators who want more.",
    price: "$9.99",
    period: "/ month",
    credits: "80 credits / month",
    features: [
      "Everything in Free",
      "80 monthly credits",
      "Access to premium tools",
      "High-quality generations",
      "Priority processing",
    ],
  },
  {
    code: "premium",
    name: "Premium",
    description: "More power. More possibilities.",
    price: "$19.99",
    period: "/ month",
    credits: "200 credits / month",
    popular: true,
    features: [
      "Everything in Pro",
      "200 monthly credits",
      "Advanced creative tools",
      "Priority generation",
      "Premium support",
    ],
  },
  {
    code: "ad_free",
    name: "Ad-Free",
    description: "Enjoy CREATORLY without ads.",
    price: "$4.99",
    period: "/ month",
    credits: "No extra credits",
    features: [
      "Ad-free experience",
      "No advertising",
      "Keep your current plan",
      "Can be combined with Pro",
      "Can be combined with Premium",
    ],
  },
];

export default function PricingPage() {
  const paddle = usePaddle();
  const [yearly, setYearly] = useState(false);
  const [loading, setLoading] = useState("");

  async function handleCheckout(planCode: string) {
    if (planCode === "free") {
      window.location.href = "/dashboard";
      return;
    }

    if (!paddle) {
      alert("Payment system is loading. Please try again.");
      return;
    }

    const code =
      planCode === "ad_free"
        ? yearly
          ? "ad_free_yearly"
          : "ad_free_monthly"
        : planCode;

    try {
      setLoading(code);

      const response = await fetch("/api/paddle/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ planCode: code }),
      });

      const data = await response.json();

      if (!response.ok || !data.transactionId) {
        throw new Error(
          data.error || "Unable to create checkout transaction."
        );
      }

      paddle.Checkout.open({
        transactionId: data.transactionId,
      });
    } catch (error) {
      console.error("Checkout error:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading("");
    }
  }

  return (
    <main className="pricing-page">
      <div className="pricing-glow pricing-glow-one" />
      <div className="pricing-glow pricing-glow-two" />

      <nav className="pricing-nav">
        <a href="/" className="pricing-logo">
          CREATORLY<span>.</span>
        </a>
        <a href="/dashboard" className="back-link">
          ← Dashboard
        </a>
      </nav>

      <section className="pricing-hero">
        <div className="eyebrow">
          <span className="eyebrow-dot" />
          SIMPLE & TRANSPARENT PRICING
        </div>

        <h1>
          Create without
          <br />
          <span>limits.</span>
        </h1>

        <p>
          Choose the right plan for your creative journey.
          Powerful tools, more possibilities, and complete
          control over your workflow.
        </p>

        <div className="pricing-note">
          All plans are designed to help you create more.
        </div>
      </section>

      <section className="pricing-section">
        <div className="plans-grid">
          {plans.map((plan) => {
            const isAdFree = plan.code === "ad_free";
            const price = isAdFree && yearly ? "$39.99" : plan.price;
            const period = isAdFree && yearly ? "/ year" : plan.period;
            const activeCode = isAdFree
              ? yearly
                ? "ad_free_yearly"
                : "ad_free_monthly"
              : plan.code;

            return (
              <article
                key={plan.code}
                className={`plan-card ${
                  plan.popular ? "popular-card" : ""
                }`}
              >
                {plan.popular && (
                  <div className="popular-label">
                    MOST POPULAR
                  </div>
                )}

                <div className="plan-top">
                  <h2>{plan.name}</h2>
                  <p>{plan.description}</p>
                </div>

                {isAdFree && (
                  <div className="billing-toggle">
                    <button
                      className={!yearly ? "selected" : ""}
                      onClick={() => setYearly(false)}
                    >
                      Monthly
                    </button>
                    <button
                      className={yearly ? "selected" : ""}
                      onClick={() => setYearly(true)}
                    >
                      Yearly
                      <span>Save 33%</span>
                    </button>
                  </div>
                )}

                <div className="plan-price">
                  <strong>{price}</strong>
                  <span>{period}</span>
                </div>

                <div className="credit-box">
                  <span className="credit-icon">✦</span>
                  {plan.credits}
                </div>

                <div className="plan-divider" />

                <p className="features-heading">
                  WHAT&apos;S INCLUDED
                </p>

                <ul className="features-list">
                  {plan.features.map((feature) => (
                    <li key={feature}>
                      <span>✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>

                <button
                  className={`plan-button ${
                    plan.popular ? "primary-button" : ""
                  }`}
                  disabled={loading !== ""}
                  onClick={() => handleCheckout(plan.code)}
                >
                  {loading === activeCode
                    ? "Please wait..."
                    : plan.code === "free"
                      ? "Get started"
                      : "Choose " + plan.name}
                  <span>↗</span>
                </button>

                {isAdFree && (
                  <p className="plan-footnote">
                    Independent add-on. Does not include credits.
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section className="pricing-bottom">
        <h2>Have questions?</h2>
        <p>
          Your creative journey starts with the right tools.
          Choose your plan and start creating.
        </p>
        <a href="/">Explore CREATORLY →</a>
      </section>

      <footer className="pricing-footer">
        <span>© {new Date().getFullYear()} CREATORLY</span>
        <span>Built for creators.</span>
      </footer>

      <style jsx>{`
        .pricing-page {
          min-height: 100vh;
          position: relative;
          overflow: hidden;
          background: #090910;
          color: #f7f6fb;
          font-family: "Plus Jakarta Sans", sans-serif;
          padding: 0 5%;
        }

        .pricing-glow {
          position: absolute;
          width: 420px;
          height: 420px;
          border-radius: 50%;
          filter: blur(130px);
          opacity: .13;
          pointer-events: none;
        }

        .pricing-glow-one {
          background: #a855f7;
          top: 100px;
          left: -200px;
        }

        .pricing-glow-two {
          background: #d8ff35;
          top: 550px;
          right: -300px;
          opacity: .06;
        }

        .pricing-nav {
          max-width: 1320px;
          margin: auto;
          height: 88px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid rgba(255,255,255,.07);
          position: relative;
          z-index: 2;
        }

        .pricing-logo {
          color: #fff;
          font-size: 21px;
          font-weight: 900;
          letter-spacing: -1px;
          text-decoration: none;
        }

        .pricing-logo span {
          color: #d8ff35;
        }

        .back-link {
          color: #aaa6b8;
          text-decoration: none;
          font-size: 13px;
        }

        .pricing-hero {
          position: relative;
          text-align: center;
          max-width: 750px;
          margin: 95px auto 75px;
        }

        .eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          padding: 10px 16px;
          border: 1px solid rgba(168,85,247,.25);
          border-radius: 50px;
          background: rgba(168,85,247,.08);
          color: #d2a4ff;
          font-size: 10px;
          letter-spacing: 1.7px;
          font-weight: 800;
        }

        .eyebrow-dot {
          width: 7px;
          height: 7px;
          background: #d8ff35;
          border-radius: 50%;
          box-shadow: 0 0 12px #d8ff35;
        }

        .pricing-hero h1 {
          font-size: clamp(48px, 7vw, 82px);
          line-height: 1.08;
          letter-spacing: -5px;
          margin: 27px 0 20px;
          font-weight: 900;
        }

        .pricing-hero h1 span {
          background: linear-gradient(100deg, #d2a4ff, #a855f7);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }

        .pricing-hero > p {
          color: #a5a2b4;
          font-size: 15px;
          line-height: 1.9;
          max-width: 580px;
          margin: auto;
        }

        .pricing-note {
          margin-top: 22px;
          color: #777487;
          font-size: 11px;
        }

        .pricing-section {
          position: relative;
          max-width: 1320px;
          margin: auto;
        }

        .plans-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 17px;
          align-items: stretch;
        }

        .plan-card {
          position: relative;
          display: flex;
          flex-direction: column;
          min-width: 0;
          padding: 29px 23px 24px;
          border: 1px solid rgba(255,255,255,.09);
          border-radius: 20px;
          background: linear-gradient(155deg, #171522, #101019);
          transition: transform .25s, border-color .25s;
        }

        .plan-card:hover {
          transform: translateY(-5px);
          border-color: rgba(168,85,247,.5);
        }

        .popular-card {
          border-color: rgba(168,85,247,.75);
          background: linear-gradient(155deg, #21172f, #12101c);
          box-shadow: 0 0 40px rgba(168,85,247,.10);
        }

        .popular-label {
          position: absolute;
          top: -13px;
          right: 18px;
          padding: 7px 12px;
          border-radius: 30px;
          background: #a855f7;
          color: #fff;
          font-size: 9px;
          letter-spacing: 1px;
          font-weight: 900;
        }

        .plan-top h2 {
          font-size: 21px;
          margin: 0 0 8px;
          font-weight: 800;
        }

        .plan-top p {
          color: #9692a5;
          font-size: 11px;
          line-height: 1.6;
          min-height: 35px;
          margin: 0;
        }

        .plan-price {
          display: flex;
          align-items: baseline;
          gap: 6px;
          margin: 26px 0 18px;
        }

        .plan-price strong {
          font-size: 37px;
          letter-spacing: -2px;
        }

        .plan-price > span {
          color: #9692a5;
          font-size: 11px;
        }

        .credit-box {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 12px;
          border: 1px solid rgba(216,255,53,.12);
          border-radius: 10px;
          background: rgba(216,255,53,.045);
          color: #e2f5a1;
          font-size: 11px;
          font-weight: 700;
        }

        .credit-icon {
          color: #d8ff35;
          font-size: 16px;
        }

        .plan-divider {
          height: 1px;
          background: rgba(255,255,255,.08);
          margin: 24px 0;
        }

        .features-heading {
          color: #777487;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.5px;
          margin: 0 0 17px;
        }

        .features-list {
          list-style: none;
          padding: 0;
          margin: 0 0 28px;
          display: grid;
          gap: 15px;
          flex: 1;
        }

        .features-list li {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          color: #c3c0ce;
          font-size: 11px;
          line-height: 1.5;
        }

        .features-list li span {
          color: #d8ff35;
          font-weight: 900;
        }

        .plan-button {
          width: 100%;
          border: 1px solid rgba(255,255,255,.14);
          border-radius: 11px;
          padding: 14px;
          color: #fff;
          background: rgba(255,255,255,.04);
          font-family: inherit;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
          display: flex;
          justify-content: center;
          gap: 10px;
          transition: .2s;
        }

        .plan-button:hover:not(:disabled) {
          border-color: #a855f7;
          background: rgba(168,85,247,.12);
        }

        .primary-button {
          color: #fff;
          background: #8e43d5;
          border-color: #a855f7;
        }

        .primary-button:hover:not(:disabled) {
          background: #a855f7;
        }

        .plan-button:disabled {
          opacity: .55;
          cursor: not-allowed;
        }

        .plan-footnote {
          color: #777487;
          text-align: center;
          font-size: 9px;
          line-height: 1.6;
          margin: 12px 0 0;
        }

        .billing-toggle {
          display: flex;
          gap: 4px;
          padding: 4px;
          background: #0b0a12;
          border: 1px solid rgba(255,255,255,.08);
          border-radius: 9px;
          margin-top: 19px;
        }

        .billing-toggle button {
          flex: 1;
          border: 0;
          border-radius: 7px;
          padding: 9px 5px;
          color: #aaa6b8;
          background: transparent;
          font-size: 10px;
          cursor: pointer;
        }

        .billing-toggle button.selected {
          color: white;
          background: #30213f;
        }

        .billing-toggle button span {
          display: block;
          color: #d8ff35;
          font-size: 8px;
          margin-top: 4px;
        }

        .pricing-bottom {
          text-align: center;
          padding: 100px 20px 80px;
        }

        .pricing-bottom h2 {
          font-size: 29px;
          letter-spacing: -1px;
        }

        .pricing-bottom p {
          color: #9692a5;
          font-size: 13px;
          line-height: 1.8;
        }

        .pricing-bottom a {
          display: inline-block;
          margin-top: 14px;
          color: #d8ff35;
          text-decoration: none;
          font-size: 12px;
          font-weight: 800;
        }

        .pricing-footer {
          max-width: 1320px;
          margin: auto;
          padding: 25px 0;
          border-top: 1px solid rgba(255,255,255,.07);
          display: flex;
          justify-content: space-between;
          color: #777487;
          font-size: 10px;
        }

        @media (max-width: 1100px) {
          .plans-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 24px;
          }
        }

        @media (max-width: 600px) {
          .pricing-page {
            padding: 0 17px;
          }

          .pricing-nav {
            height: 70px;
          }

          .pricing-hero {
            margin: 65px auto 55px;
          }

          .pricing-hero h1 {
            font-size: 53px;
            letter-spacing: -3px;
          }

          .pricing-hero > p {
            font-size: 13px;
          }

          .plans-grid {
            grid-template-columns: 1fr;
            gap: 25px;
          }

          .plan-card {
            padding: 27px 22px;
          }

          .pricing-bottom {
            padding: 70px 10px;
          }

          .pricing-footer {
            gap: 10px;
            flex-wrap: wrap;
          }
        }
      `}</style>
    </main>
  );
}
