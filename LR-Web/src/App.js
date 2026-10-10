import logo from './logo.svg';
import './App.css';
import TypingEffectBox from './Components/TypingEffectBox';

import HomepageItem from './Components/HomepageItem';
import PageToc from './Components/PageToc';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import HomePage from './Pages/HomePage';





function App() {
  

  return (
      <BrowserRouter>
      {/* Navigation */}
      <nav>
        <Link to="/">HomePage</Link> |{" "}
      </nav>

      {/* Routes */}
      <Routes>
        <Route path="/" element={<HomePage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;


/*



  




  
*/
