import { Link, NavLink } from 'react-router-dom'
import type { NavLinkRenderProps } from 'react-router-dom'
import './Header.css'

function Header({ signedIn }: { signedIn: boolean }) {
  const linkClass = ({ isActive }: NavLinkRenderProps) =>
    'header__link' + (isActive ? ' header__link--active' : '')

  return (
    <header className="header">
      <div className="header__inner">
        <Link to="/" className="header__logo">
          <span className="header__mark" aria-hidden="true">♫</span>
          TabOnline
        </Link>

        <nav className="header__nav" aria-label="Главная навигация">
          <NavLink to="/my-tabs" className={linkClass}>Мои табулатуры</NavLink>
        </nav>

        <div className="header__right">
          <NavLink to="/account" className={linkClass}>
            {signedIn ? 'Мой аккаунт' : 'Войти'}
          </NavLink>
          <Link to="/create" className="button button--primary">
            <span aria-hidden="true">+</span>Загрузить
          </Link>
        </div>
      </div>
    </header>
  )
}

export default Header
