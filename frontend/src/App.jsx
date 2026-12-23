
import './App.css'

import Camera from './Camera'

const queryParams = new URLSearchParams(window.location.search)
const selectedProductImage = queryParams.get('productImage')
const selectedProductName = queryParams.get('productName') || 'Selected Outfit'
const selectedProductSource = queryParams.get('source') || 'Shopping website'

function App() {
  return (
    <div className="app">

      {/* Navigation Bar */}
      <nav className="navbar">
        <div className="logo">
          VirtualFit <span>AI</span>
        </div>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#camera">Virtual Try-On</a>
          <a href="#about">About</a>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero-section" id="home">
        <div className="hero-content">

          <p className="hero-subtitle">
            EXPERIENCE THE FUTURE OF FASHION
          </p>

          <h1>
            Try Your Favourite
            <br />
            Outfits Virtually
          </h1>

          <p className="hero-description">
            Discover Indian and Western fashion with
            AI-powered virtual try-on technology.
          </p>

          <a href="#camera" className="hero-button">
            Start Virtual Try-On
          </a>

        </div>
      </section>

      {/* Selected Product from Shopping Website */}
      {selectedProductImage && (
        <section
          className="selected-product-section"
          style={{ padding: '40px 20px', textAlign: 'center' }}
        >
          <p>YOUR SELECTED OUTFIT</p>
          <h2>{selectedProductName}</h2>
          <p>Selected from {selectedProductSource}</p>

          <img
            src={selectedProductImage}
            alt={selectedProductName}
            style={{
              display: 'block',
              width: 'min(100%, 360px)',
              maxHeight: '480px',
              objectFit: 'contain',
              margin: '20px auto',
              borderRadius: '12px'
            }}
            onError={(event) => {
              event.currentTarget.alt =
                'Unable to load this product image. Try selecting another image.'
              event.currentTarget.style.display = 'none'
            }}
          />
        </section>
      )}

      {/* Camera Section */}
      <section id="camera">
        <Camera />
      </section>

      {/* About Section */}
      <section className="about-section" id="about">

        <p>ABOUT VIRTUALFIT AI</p>

        <h2>Fashion Meets Artificial Intelligence</h2>

        <span>
          VirtualFit AI combines computer vision and generative AI
          to create an interactive virtual fashion experience.
          Explore different outfits and discover your style.
        </span>

      </section>

      {/* Footer */}
      <footer className="footer">

        <h2>VirtualFit AI</h2>

        <p>
          Redefining Fashion Through Artificial Intelligence
        </p>

        <p>
          © 2026 VirtualFit AI. All Rights Reserved.
        </p>

      </footer>

    </div>
  )
}

export default App
