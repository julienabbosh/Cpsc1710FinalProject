"use client";
import { useEffect, useState } from "react";
export function BiteMark({ hero = false }: { hero?: boolean }) {
  return (
    <img
      className={hero ? "bite-mark hero-mark" : "bite-mark"}
      src="/waffle-mark.svg"
      alt=""
      aria-hidden="true"
    />
  );
}
export function TypedGreeting({
  phrase = "Let’s find your next bite.",
}: {
  phrase?: string;
}) {
  const [text, setText] = useState(phrase);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let i = 0;
    setText("");
    const timer = setInterval(() => {
      i++;
      setText(phrase.slice(0, i));
      if (i >= phrase.length) clearInterval(timer);
    }, 52);
    return () => clearInterval(timer);
  }, [phrase]);
  return (
    <span aria-label={phrase} className="typed-greeting">
      <span aria-hidden="true">
        {text}
        <span
          className={text === phrase ? "type-cursor finished" : "type-cursor"}
        />
      </span>
    </span>
  );
}
