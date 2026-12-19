import { Link } from "react-router-dom";
import "../CascadingStyleSheets/NotFoundPage.css";

function NotFoundPage() {
  return (
    <div className="not-found-page">
      <div className="not-found-content">

        <div className="not-found-error">
          <span>ERROR</span>
          <h1>404</h1>
        </div>

        <div className="not-found-divider" />

        <div className="not-found-message">
          <h2>Well, this is awkward.</h2>

          <p>
            The page you're looking for doesn't seem to exist.
            It may have been moved, deleted, or perhaps you
            just took a wrong turn.
          </p>

          <p className="not-found-subtext">
            Either way, there's nothing to see here.
          </p>
        </div>

        <div className="not-found-actions">
          <Link to="/" className="not-found-home">
            <span className="not-found-home-arrow">←</span>
            Back to homepage
          </Link>
        </div>

        <div className="not-found-footer">
          <span>LUKE RICHARDS</span>
          <span>PAGE NOT FOUND</span>
        </div>

      </div>
    </div>
  );
}

export default NotFoundPage;
