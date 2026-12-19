import logo from './logo.svg';
import './App.css';
import TypingEffectBox from './Components/TypingEffectBox';

import HomepageItem from './Components/HomepageItem';
import PageToc from './Components/PageToc';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import HomePage from './Pages/HomePage';
import AboutPage from './Pages/AboutPage';
import SurvivorsPage from './Pages/SurvivorsPage';
import Breakout  from './Pages/FSBreakoutPage';
import NotFoundPage from './Pages/NotFoundPage';




function App() {
  

  return (
      <BrowserRouter>
      {/* Navigation */}
      {/*
      <nav>
        <Link to="/">HomePage</Link> |{" "}
        <Link to="/about">About</Link> |{" "}
      </nav>
      */}

      {/* Routes */}
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/survivors" element={<SurvivorsPage />} />
        <Route path="/breakout" element={<Breakout />} />

        {/* Must be last */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;


/*



  




  
*/
