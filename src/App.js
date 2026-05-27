import './App.css';
import { images } from "./db/images";
import { Home, Task } from "./pages";
import { useBrowser } from "./context/browser-context";
import { useEffect } from 'react';
import { useWallpaperColor } from './hooks/useWallpaperColor';

const index = Math.floor(Math.random() * images.length);
const bgImage = images[index].image;

function App() {

  const {name, browserDispatch} = useBrowser();

  // Extract vibrant color from the wallpaper and set --text-color-primary
  useWallpaperColor(bgImage);

  useEffect(() => {
    const userName = localStorage.getItem("name");
    browserDispatch({
      type: "NAME",
      payload: userName
    });
  }, [])

  return (
    <div className="app" style={{backgroundImage: `url("${bgImage}")`}}>
      { name ? <Task /> : <Home />}
    </div>
  );
}

export default App;
