import Icon from "./Icon";

export default function HomeInfo() {
  return (
    <div className="island-intro">
      <p className="island-status"><span />Open to opportunities</p>
      <h1 id="home-title">Chikeziem<br />Nwadinobi</h1>
      <p className="island-role">Senior Software Engineer &amp; Technical Lead</p>
      <p className="island-proof">I scaled backend services to <strong>10M requests a day</strong> and built AI tools that cut review time by <strong>30%</strong>.</p>
      <div className="island-actions">
        <a href="#selected-work" className="island-primary">View my work <Icon name="arrowDown" size={19} /></a>
        <a href="/Chikeziem-Nwadinobi-CV.pdf" download className="island-secondary">Download CV <Icon name="download" size={19} /></a>
      </div>
    </div>
  );
}
