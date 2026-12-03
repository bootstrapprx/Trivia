import * as React from "react";

const numericMatrix = /(\[[−+\d.,\s-]+(?:;[−+\d.,\s-]+)+\])/g;

export function QuestionText({ text }: { text: string }) {
  return (
    <span className="question-text">
      {text.split(numericMatrix).map((part, index) => {
        if (index % 2 === 0)
          return <React.Fragment key={index}>{part}</React.Fragment>;

        const rows = part
          .slice(1, -1)
          .split(";")
          .map(row => row.trim().split(/\s+/));
        if (rows.some(row => row.length !== rows[0].length)) {
          return <React.Fragment key={index}>{part}</React.Fragment>;
        }
        const widths = rows[0].map((_, column) =>
          Math.max(...rows.map(row => row[column].length))
        );
        return (
          <span className="question-matrix" key={index}>
            {rows.map((row, rowIndex) => (
              <span key={rowIndex}>
                {row
                  .map((cell, column) => cell.padStart(widths[column]))
                  .join(" ")}
              </span>
            ))}
          </span>
        );
      })}
    </span>
  );
}
