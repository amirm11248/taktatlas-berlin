import { type ComponentProps } from "react";
import { cva } from "class-variance-authority";
import { twMerge } from "tailwind-merge";
import { clsx } from "clsx";
import { motion } from "motion/react";
const button = cva("btn", {
  variants: { kind: { primary: "primary", icon: "icon", sub: "secondary" } },
});
export function Button({
  className,
  kind,
  ...props
}: ComponentProps<"button"> & { kind?: "primary" | "icon" | "sub" }) {
  return (
    <button
      type="button"
      className={twMerge(clsx(button({ kind }), className))}
      {...props}
    />
  );
}
const digits: Record<string, string[]> = {
  "0": ["01110", "11011", "11011", "11011", "11011", "11011", "01110"],
  "1": ["00110", "01110", "10110", "00110", "00110", "00110", "11111"],
  "2": ["01110", "11011", "00011", "00110", "01100", "11000", "11111"],
  "3": ["11110", "00011", "00011", "01110", "00011", "00011", "11110"],
  "4": ["00011", "00111", "01111", "11011", "11111", "00011", "00011"],
  "5": ["11111", "11000", "11000", "11110", "00011", "11011", "01110"],
  "6": ["01110", "11000", "11000", "11110", "11011", "11011", "01110"],
  "7": ["11111", "00011", "00011", "00110", "01100", "01100", "01100"],
  "8": ["01110", "11011", "11011", "01110", "11011", "11011", "01110"],
  "9": ["01110", "11011", "11011", "01111", "00011", "00011", "01110"],
  "%": [
    "0110001",
    "1010010",
    "1100010",
    "0001000",
    "0100011",
    "0100101",
    "1000110",
  ],
  ".": ["0", "0", "0", "0", "0", "1", "1"],
  ",": ["00", "00", "00", "00", "01", "01", "10"],
  " ": ["0"],
  ":": ["0", "1", "1", "0", "1", "1", "0"],
};
export function Matrix({ value }: { value: string }) {
  const dots: React.ReactNode[] = [];
  let x = 0;
  for (const c of value) {
    const grid = digits[c] || digits[" "];
    grid.forEach((s, j) =>
      [...s].forEach((v, i) => {
        if (v === "1")
          dots.push(
            <circle
              key={dots.length}
              cx={x + i + 0.5}
              cy={j + 0.5}
              r={0.435}
            />,
          );
      }),
    );
    x += grid[0].length + 1;
  }
  return (
    <motion.svg
      key={value}
      className="matrix"
      aria-label={value}
      role="img"
      viewBox={"0 0 " + (x - 1) + " 7"}
      initial={{ opacity: 0.55 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
    >
      {dots}
    </motion.svg>
  );
}
