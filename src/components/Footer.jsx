import { Link } from "react-router-dom";
import { github, linkedin } from "./contact-links";

import "./site-shell.css";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <p>© {new Date().getFullYear()} Chikeziem Nwadinobi</p>
        <nav aria-label="Footer links">
          <a href={github}>GitHub</a>
          <a href={linkedin}>LinkedIn</a>
          <Link to="/contact">Contact</Link>
        </nav>
      </div>
      <details className="scene-credits">
        <summary>3D artwork credits</summary>
        <p>Adapted models in the animated scenes are available under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>
        <ul>
          <li><a href="https://sketchfab.com/3d-models/foxs-islands-163b68e09fcc47618450150be7785907">Fox’s islands by nimzu</a> · Materials, landscape and lighting adapted for the portfolio.</li>
          <li><a href="https://sketchfab.com/3d-models/stylized-ww1-plane-c4edeb0e410f46e8a4db320879f0a1db">Stylized WW1 Plane by AntijnvanderGun</a> · Flight animation and mesh batching adapted.</li>
          <li><a href="https://sketchfab.com/3d-models/phoenix-bird-844ba0cf144a413ea92c779f18912042">Phoenix bird by NORBERTO-3D</a> · Flight path adapted.</li>
          <li><a href="https://sketchfab.com/3d-models/fox-f372c04de44640fbb6a4f9e4e5845c78">Fox by victory_mirosya</a> · Scene lighting and framing adapted.</li>
        </ul>
      </details>
    </footer>
  );
}
