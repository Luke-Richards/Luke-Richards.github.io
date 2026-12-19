
import React from 'react';
import SnakeGame from '../Components/SnakeGame';
import SiteHeader from '../Components/SiteHeader';
import '../CascadingStyleSheets/Main.css';

const AboutPage = () => {
  return (
    <div>
      <SiteHeader/>
    
      <main className="about-page">
        
        <section className="about-hero">
          <span className="about-eyebrow">GET TO KNOW ME</span>
          <h1>About This Website</h1>
          <p>
            Welcome! This website is a place to showcase my projects,
            interests, and experiments with web development.
          </p>
        </section>

        <section className="about-content">
          <div className="about-card">
            <h2>A Little About This Site</h2>
            <p>
              This website was built with React and serves as a place
              to experiment with different technologies, showcase
              projects, and learn new things.
            </p>
            <p>
              Feel free to explore the site and try out the little
              Snake game below!
            </p>
          </div>

          <div className="about-game-section">
            <div className="about-game-heading">
              <div>
                <span className="about-eyebrow">A LITTLE INTERACTIVE FUN</span>
                <h2>Snake</h2>
              </div>
              <p>How long can you survive?</p>
            </div>

            <SnakeGame />
          </div>
        </section>

        <style>{`
          .about-page {
            width: 100%;
            min-height: 100vh;
            padding: 60px 24px 80px;
            box-sizing: border-box;
            color: #586e75;
            background: #fdf6e3;
          }

          .about-hero {
            max-width: 850px;
            margin: 0 auto 55px;
            text-align: center;
          }

          .about-eyebrow {
            display: block;
            margin-bottom: 12px;
            color: #268bd2;
            font-size: 0.75rem;
            font-weight: 700;
            letter-spacing: 2px;
          }

          .about-hero h1 {
            margin: 0 0 20px;
            color: #073642;
            font-size: clamp(2.4rem, 6vw, 4rem);
          }

          .about-hero p {
            max-width: 650px;
            margin: auto;
            font-size: 1.1rem;
            line-height: 1.8;
          }

          .about-content {
            max-width: 1050px;
            margin: auto;
          }

          .about-card {
            padding: 30px;
            margin-bottom: 45px;
            background: #eee8d5;
            border: 1px solid #d6cfbb;
            border-radius: 14px;
          }

          .about-card h2,
          .about-game-heading h2 {
            margin-top: 0;
            color: #073642;
          }

          .about-card p {
            line-height: 1.8;
          }

          .about-game-heading {
            display: flex;
            align-items: end;
            justify-content: space-between;
            gap: 20px;
            margin-bottom: 20px;
          }

          .about-game-heading h2 {
            margin-bottom: 0;
            font-size: 2rem;
          }

          .about-game-heading p {
            color: #657b83;
          }

          @media (max-width: 600px) {
            .about-page {
              padding: 40px 15px;
            }

            .about-game-heading {
              align-items: start;
              flex-direction: column;
              gap: 5px;
            }

            .about-card {
              padding: 20px;
            }
          }
        `}</style>
      </main>
    </div>
  );
};

export default AboutPage;
