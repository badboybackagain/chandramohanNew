import React, { useState, useEffect, useRef } from "react";

const CustomCursor = () => {
  const cursorRef = useRef(null);
  const cursorTextRef = useRef(null);
  const [isHovering, setIsHovering] = useState(false);
  const [cursorText, setCursorText] = useState("");

  useEffect(() => {
    const moveCursor = (e) => {
      if (cursorRef.current) {
        cursorRef.current.style.left = `${e.clientX}px`;
        cursorRef.current.style.top = `${e.clientY}px`;
      }
      if (cursorTextRef.current) {
        cursorTextRef.current.style.left = `${e.clientX}px`;
        cursorTextRef.current.style.top = `${e.clientY}px`;
      }
    };

    const handleMouseOver = (e) => {
      const target = e.target.closest("[data-cursor-hover]");
      if (target) {
        setIsHovering(true);
        setCursorText(target.getAttribute("data-cursor-text") || "");
      }
    };

    const handleMouseOut = (e) => {
      const target = e.target.closest("[data-cursor-hover]");
      if (target) {
        setIsHovering(false);
        setCursorText("");
      }
    };

    document.addEventListener("mousemove", moveCursor);
    document.addEventListener("mouseover", handleMouseOver);
    document.addEventListener("mouseout", handleMouseOut);

    return () => {
      document.removeEventListener("mousemove", moveCursor);
      document.removeEventListener("mouseover", handleMouseOver);
      document.removeEventListener("mouseout", handleMouseOut);
    };
  }, []);

  return (
    <>
      <div
        ref={cursorRef}
        className={`custom-cursor ${isHovering ? "hover" : ""}`}
      />
      {cursorText && (
        <div
          ref={cursorTextRef}
          className={`custom-cursor-text ${isHovering ? "visible" : ""}`}
        >
          <svg viewBox="0 0 100 100" width="80" height="80">
            <defs>
              <path
                id="circle"
                d="M 50, 50 m -37, 0 a 37,37 0 1,1 74,0 a 37,37 0 1,1 -74,0"
              />
            </defs>
            <text fontSize="8.5" fill="#C88D74" fontWeight="600" letterSpacing="2">
              <textPath href="#circle">
                {cursorText} • {cursorText} •
              </textPath>
            </text>
          </svg>
        </div>
      )}
    </>
  );
};

export default CustomCursor;
