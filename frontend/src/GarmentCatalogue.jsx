import './GarmentCatalogue.css'

import kurta from './assets/garments/kurta.jpg'
import saree from './assets/garments/saree.jpg'
import lehenga from './assets/garments/lehenga.jpg'
import tshirt from './assets/garments/tshirt.jpg'
import shirt from './assets/garments/shirt.jpg'
import dress from './assets/garments/dress.jpg'

function GarmentCatalogue() {
  const garments = [
    { id: 1, name: "Kurta", category: "Indian Wear", image: kurta },
    { id: 2, name: "Saree", category: "Indian Wear", image: saree },
    { id: 3, name: "Lehenga", category: "Indian Wear", image: lehenga },
    { id: 4, name: "T-Shirt", category: "Western Wear", image: tshirt },
    { id: 5, name: "Formal Shirt", category: "Western Wear", image: shirt },
    { id: 6, name: "Dress", category: "Western Wear", image: dress }
  ]

  return (
    <section className="catalogue-section" id="catalogue">
      <div className="catalogue-heading">
        <p>EXPLORE OUR COLLECTION</p>
        <h2>Choose Your Style</h2>
        <span>Select an outfit to begin your virtual try-on experience.</span>
      </div>

      <div className="garment-grid">
        {garments.map((garment) => (
          <div className="garment-card" key={garment.id}>
            <img src={garment.image} alt={garment.name} />

            <div className="garment-info">
              <h3>{garment.name}</h3>
              <p>{garment.category}</p>
              <button>Select Outfit</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export default GarmentCatalogue