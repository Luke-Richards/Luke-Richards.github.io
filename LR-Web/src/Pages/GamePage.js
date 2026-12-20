

import { Link } from "react-router-dom";
import "../CascadingStyleSheets/GamePage.css";

export default function GamePage({ game: Game }) {
    if (!Game) {
        return (
            <main className="game-page game-page-error">
                <div className="game-error-panel">
                    <span className="game-error-label">ERROR</span>

                    <h2>Well, this is awkward.</h2>

                    <p>
                        Looks like there's no game here.
                        Either the game hasn't been added yet,
                        or something went wrong.
                    </p>

                    <div className="game-error-divider" />

                    <p>Either way, there's nothing to play here.</p>

                    <Link to="/" className="game-error-button">
                        ← Back to homepage
                    </Link>

                    <footer>
                        <span>LUKE RICHARDS</span>
                        <span>GAME NOT FOUND</span>
                    </footer>
                </div>
            </main>
        );
    }

    return (
        <main className="game-page">
            <Game />
        </main>
    );
}


