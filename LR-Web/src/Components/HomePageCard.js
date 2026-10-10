import React from "react";
import "../CascadingStyleSheets/HomePageCard.css";

function HomePageCard({
  title,
  description,
  image,
  link,
}) {
  return (
    <a href={link} className="card">
      <div className="card-image-wrapper">
        <img
          src={image}
          alt=""
          className="card-image"
        />
      </div>

      <div className="card-content">
        <h2 className="card-title">{title}</h2>

        <p className="card-description">
          {description}
        </p>

        <span className="card-link-text">
          Learn More
          <span className="card-arrow" aria-hidden="true">
            →
          </span>
        </span>
      </div>
    </a>
  );
}

export default HomePageCard;