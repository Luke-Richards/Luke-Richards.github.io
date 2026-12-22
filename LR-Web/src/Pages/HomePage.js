import SiteHeader from '../Components/SiteHeader';
import HomePageCard from '../Components/HomePageCard';
import React, { useEffect, useRef, useState } from 'react';
import '../CascadingStyleSheets/Main.css';

function HomePage() {
  useEffect(() => {
    document.title = 'L.R. Web';
  }, []);

  const contentRef = useRef<HTMLInputElement>(null);
  return (
    <div className="App">
        <div className='background-container'>
        </div>
        <div className='foreground-container'>
          <SiteHeader/>
          <div className='center-panel'>
            <div className="card-container">

                {/* About Page*/}
                <HomePageCard
                    title="About"
                    description="Find out about this website."
                    image="/Palette.png"
                    link="/about"
                    footer="Learn More"
                />

                <HomePageCard
                    title="Survivors"
                    description="play the game"
                    image="/SurvivorsGame.png"
                    link="/game/survivors"
                    footer="play now"
                />

                <HomePageCard
                    title="PH"
                    description="PH"
                    link="/about"
                />
            </div>`
          </div>
        </div>
      </div>
  );
}

export default HomePage;