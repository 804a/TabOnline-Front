import { Link, NavLink } from 'react-router-dom'
import type { NavLinkRenderProps } from 'react-router-dom'
import './Header.css'

function Header({ signedIn }: { signedIn: boolean }) {
  const linkClass = ({ isActive }: NavLinkRenderProps) =>
    'header__link' + (isActive ? ' header__link--active' : '')

  return (
    <header className="header">
      <div className="header__left">
        <Link to="/" className="header__logo">TabOnline</Link>
      </div>

      <nav className="header__nav">
        <NavLink to="/my-tabs" className={linkClass}>
          Мои табулатуры
        </NavLink>
      </nav>

      <div className="header__right">
        <NavLink to="/account" className={linkClass}>
          {signedIn ? 'Мой аккаунт' : 'Войти'}
        </NavLink>
        <Link to="/create" className="header__button">Загрузить</Link>
      </div>
    </header>
  )
}

export default Header
