import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import HomePage from './Pages/HomePage';
import AboutPage from './Pages/AboutPage';
import SurvivorsGame from './Components/SurvivorsGame';
import Breakout  from './Pages/FSBreakoutPage';
import NotFoundPage from './Pages/NotFoundPage';
import GamePage from './Pages/GamePage';


function App() {
  return (
      <BrowserRouter>
      {/* Routes */}
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/game/survivors" element={<GamePage game={SurvivorsGame} />} />
        <Route path="/breakout" element={<Breakout />} />
        <Route path="/game" element={<GamePage />} />
        {/*element={<GamePage game={} />}*/}

        {/* Must be last */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
