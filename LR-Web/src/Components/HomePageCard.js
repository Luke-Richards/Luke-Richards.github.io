
import React from "react";
import { Link } from "react-router-dom";
import "../CascadingStyleSheets/HomePageCard.css";

function HomePageCard({ title, description, footer = "More", image = "/default2_LS.png", link }) {

    const handlePointerMove = (e) => {
        if (e.pointerType === "touch") return;

        const card = e.currentTarget;
        const rect = card.getBoundingClientRect();

        // Cursor position relative to the card, from -1 to 1
        const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const y = ((e.clientY - rect.top) / rect.height) * 2 - 1;

        // Tilt toward the cursor
        card.style.setProperty("--tilt-x", `${x * 7}deg`);
        card.style.setProperty("--tilt-y", `${y * -7}deg`);
    };

    const handlePointerLeave = (e) => {
        const card = e.currentTarget;
        card.style.setProperty("--tilt-x", "0deg");
        card.style.setProperty("--tilt-y", "0deg");
    };

  return (
    <Link
      to={link}
      className="card"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className="card-image-wrapper">
        <img src={image} alt="" className="card-image" />
      </div>

      <div className="card-content">
        <h2 className="card-title">{title}</h2>

        <p className="card-description">{description}</p>

        <span className="card-link-text">
          {footer}
          <span className="card-arrow" aria-hidden="true">
            →
          </span>
        </span>
      </div>
    </Link>
  );
}

export default HomePageCard;
