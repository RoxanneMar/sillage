import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container-s py-28 text-center">
      <p className="eyebrow">Erreur 404</p>
      <h1 className="mt-3 text-5xl font-medium">Cet accord s'est évaporé</h1>
      <p className="mt-4 text-mauve-500">La page que vous cherchez n'existe pas ou plus.</p>
      <Link to="/" className="btn-primary mt-8">Retour à l'accueil</Link>
    </div>
  );
}
