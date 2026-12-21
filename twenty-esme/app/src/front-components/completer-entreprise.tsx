// Action sans fenêtre : complète la fiche Entreprise sélectionnée à partir de son SIRET.
import { RestApiClient } from 'twenty-client-sdk/rest';
import { defineFrontComponent } from 'twenty-sdk/define';
import { Command, enqueueSnackbar, useSelectedRecordIds } from 'twenty-sdk/front-component';

import { COMPLETER_ENTREPRISE } from 'src/constants/universal-identifiers';

const CompleterEntreprise = () => {
  const ids = useSelectedRecordIds();
  const execute = async () => {
    if (!ids.length) {
      await enqueueSnackbar({ message: 'Sélectionnez au moins une entreprise.', variant: 'error' });
      return;
    }
    for (const id of ids.slice(0, 20)) {
      try {
        const r: any = await new RestApiClient().post('/s/entreprises/completer', { id });
        await enqueueSnackbar({ message: r?.message ?? 'Terminé.', variant: r?.ok ? 'success' : 'error' });
      } catch {
        await enqueueSnackbar({ message: 'Le remplissage a échoué. Réessayez dans un instant.', variant: 'error' });
      }
    }
  };
  return <Command execute={execute} />;
};

export default defineFrontComponent({
  universalIdentifier: COMPLETER_ENTREPRISE.front,
  name: 'completer-entreprise',
  description: 'Complète la fiche Entreprise à partir de son SIRET',
  component: CompleterEntreprise,
  isHeadless: true,
});
