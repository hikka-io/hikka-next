import { createContext, useContext } from 'react';

/**
 * Images that can't be loaded are shown as deleted ones. It's turned on only
 * in the edit history, where uploaded images may have been deleted.
 */
export const DeletedImagesContext = createContext(false);

export const useShowDeletedImages = () => useContext(DeletedImagesContext);
