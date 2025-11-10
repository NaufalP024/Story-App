import HomePage from '../pages/home/home-page.js';
import AddStoryPage from '../pages/addStory/add-story.js';
import AboutPage from '../pages/about/about-page.js';
import LoginPage from '../pages/login/login.js';
import RegisterPage from '../pages/register/register-page.js'
import FavoritePage from '../pages/favorite/favorite.js';

const routes = {
  '/': HomePage,
  '/home': HomePage,
  '/add': AddStoryPage,
  '/about': AboutPage,
  '/login': LoginPage,
  '/register': RegisterPage, 
  "/favorites": FavoritePage,
};

export default routes;
