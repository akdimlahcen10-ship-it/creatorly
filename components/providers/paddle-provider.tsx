
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  initializePaddle,
  type Paddle,
} from "@paddle/paddle-js";

const PaddleContext = createContext<Paddle | undefined>(undefined);

export function usePaddle() {
  return useContext(PaddleContext);
}

export default function PaddleProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [paddle, setPaddle] = useState<Paddle>();

  useEffect(() => {
    let mounted = true;

    async function setupPaddle() {
      const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;

      if (!token) {
        console.error("Paddle client token is missing.");
        return;
      }

      try {
        const instance = await initializePaddle({
          environment:
            process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT === "production"
              ? "production"
              : "sandbox",
          token,
        });

        if (mounted && instance) {
          setPaddle(instance);
          console.log("Paddle.js initialized successfully.");
        }
      } catch (error) {
        console.error("Paddle initialization failed:", error);
      }
    }

    setupPaddle();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <PaddleContext.Provider value={paddle}>
      {children}
    </PaddleContext.Provider>
  );
}
