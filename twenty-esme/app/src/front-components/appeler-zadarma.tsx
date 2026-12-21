// Action sans fenêtre : envoie la demande d'appel puis affiche le résultat en bas d'écran.
import { RestApiClient } from 'twenty-client-sdk/rest';
import { defineFrontComponent } from 'twenty-sdk/define';
import { Command, enqueueSnackbar, useSelectedObjectMetadata, useSelectedRecordIds } from 'twenty-sdk/front-component';

import { ZADARMA } from 'src/constants/universal-identifiers';

const AppelerZadarma = () => {
  const ids = useSelectedRecordIds();
  const objet = useSelectedObjectMetadata()?.nameSingular;

  const execute = async () => {
    if (ids.length !== 1) {
      await enqueueSnackbar({ message: 'Sélectionnez une seule fiche à appeler.', variant: 'error' });
      return;
    }
    try {
      const res: any = await new RestApiClient().post('/s/zadarma/appeler', { objet, id: ids[0] });
      const r = res?.data ?? res;
      await enqueueSnackbar({ message: r?.message ?? 'Demande envoyée.', variant: r?.ok ? 'success' : 'error' });
    } catch {
      await enqueueSnackbar({ message: 'L’appel n’a pas pu être lancé. Réessayez dans un instant.', variant: 'error' });
    }
  };

  return <Command execute={execute} />;
};

export default defineFrontComponent({
  universalIdentifier: ZADARMA.frontAppeler,
  name: 'appeler-zadarma',
  description: 'Appel en un clic via Zadarma',
  component: AppelerZadarma,
  isHeadless: true,
});
