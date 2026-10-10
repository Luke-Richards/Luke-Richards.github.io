import SiteHeader from '../Components/SiteHeader';
import HomePageCard from '../Components/HomePageCard';
import React, { useEffect, useRef, useState } from 'react';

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
                    description="Find out about this website"
                    image="/about.png"
                    buttonText="About"
                />



              <HomePageCard
                title="React Basics"
                description="Learn the fundamentals of React and build reusable UI components."
                image="https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=600"
                buttonText="Read More"
              />

              <HomePageCard
                title="CSS Flexbox"
                description="Understand how to create flexible and responsive layouts."
                image="https://images.unsplash.com/photo-1507721999472-8ed4421c4af2?w=600"
                buttonText="Explore"
              />
              <HomePageCard
                title="CSS Flexbox"
                description="Understand how to create flexible and responsive layouts."
                image="https://images.unsplash.com/photo-1507721999472-8ed4421c4af2?w=600"
                buttonText="Explore"
              />
              <HomePageCard
                title="CSS Flexbox"
                description="Understand how to create flexible and responsive layouts."
                image="https://images.unsplash.com/photo-1507721999472-8ed4421c4af2?w=600"
                buttonText="Explore"
              />
              <HomePageCard
                title="CSS Flexbox"
                description="Understand how to create flexible and responsive layouts."
                image="https://images.unsplash.com/photo-1507721999472-8ed4421c4af2?w=600"
                buttonText="Explore"
              />
              <HomePageCard
                title="CSS Flexbox"
                description="Understand how to create flexible and responsive layouts."
                image="https://images.unsplash.com/photo-1507721999472-8ed4421c4af2?w=600"
                buttonText="Explore"
              />
              <HomePageCard
                title="CSS Flexbox"
                description="Understand how to create flexible and responsive layouts."
                image="https://images.unsplash.com/photo-1507721999472-8ed4421c4af2?w=600"
                buttonText="Explore"
              />
              <HomePageCard
                title="CSS Flexbox"
                description="Understand how to create flexible and responsive layouts."
                image="https://images.unsplash.com/photo-1507721999472-8ed4421c4af2?w=600"
                buttonText="Explore"
              />
            </div>`
            
          </div>
        </div>
      </div>
  );
}

export default HomePage;