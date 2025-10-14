/**
 * QueueUtils - Utility functions for queue operations and transformations
 * Provides helper methods for queue manipulation, validation, and calculations
 */
export class QueueUtils {
  /**
   * Get visible items from a queue starting at the current index
   * This mimics the old head + tail behavior where only current and future items are shown
   */
  static getVisibleItems(queueItems: string[], currentIndex: number): string[] {
    if (currentIndex < 0 || currentIndex >= queueItems.length) {
      return [];
    }
    return queueItems.slice(currentIndex);
  }

  /**
   * Convert visible index to actual queue index
   * When displaying queue starting from currentIndex, we need to convert back to absolute indices
   */
  static visibleToAbsolute(visibleIndex: number, currentIndex: number): number {
    return currentIndex + visibleIndex;
  }

  /**
   * Convert absolute queue index to visible index
   * When we have absolute indices, convert to visible indices for display
   */
  static absoluteToVisible(absoluteIndex: number, currentIndex: number): number {
    return absoluteIndex - currentIndex;
  }

  /**
   * Check if an index is valid for the given queue
   */
  static isValidIndex(index: number, queueLength: number): boolean {
    return index >= 0 && index < queueLength;
  }

  /**
   * Get the next valid index with wrap-around behavior
   */
  static getNextIndex(currentIndex: number, queueLength: number, behavior: 'repeat' | 'stop' = 'stop'): number | null {
    const nextIndex = currentIndex + 1;
    
    if (nextIndex < queueLength) {
      return nextIndex;
    }
    
    // At the end of queue
    if (behavior === 'repeat') {
      return 0; // Wrap to beginning
    }
    
    return null; // Stop at end
  }

  /**
   * Get the previous valid index
   */
  static getPrevIndex(currentIndex: number): number | null {
    if (currentIndex > 0) {
      return currentIndex - 1;
    }
    return null; // Can't go before the beginning
  }

  /**
   * Find all occurrences of a song ID in the queue
   * Useful for handling duplicates properly
   */
  static findAllOccurrences(queueItems: string[], songId: string): number[] {
    const indices: number[] = [];
    queueItems.forEach((item, index) => {
      if (item === songId) {
        indices.push(index);
      }
    });
    return indices;
  }

  /**
   * Find the next occurrence of a song ID after the given index
   * Returns null if no occurrence is found after the index
   */
  static findNextOccurrence(queueItems: string[], songId: string, afterIndex: number): number | null {
    for (let i = afterIndex + 1; i < queueItems.length; i++) {
      if (queueItems[i] === songId) {
        return i;
      }
    }
    return null;
  }

  /**
   * Validate queue integrity - check for obvious issues
   */
  static validateQueue(queueItems: string[], currentIndex: number | null): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!Array.isArray(queueItems)) {
      errors.push('Queue items is not an array');
      return { isValid: false, errors };
    }

    if (queueItems.length === 0) {
      if (currentIndex !== null && currentIndex !== -1) {
        errors.push('Empty queue should have null or -1 current index');
      }
    } else {
      if (currentIndex === null) {
        errors.push('Non-empty queue should have a current index');
      } else if (!QueueUtils.isValidIndex(currentIndex, queueItems.length)) {
        errors.push(`Current index ${currentIndex} is out of bounds for queue length ${queueItems.length}`);
      }
    }

    // Check for empty/null song IDs
    queueItems.forEach((item, index) => {
      if (!item || typeof item !== 'string') {
        errors.push(`Invalid song ID at index ${index}: ${item}`);
      }
    });

    return { isValid: errors.length === 0, errors };
  }

  /**
   * Calculate queue statistics
   */
  static getQueueStats(queueItems: string[], currentIndex: number | null): {
    totalItems: number;
    remainingItems: number;
    completedItems: number;
    hasDuplicates: boolean;
    uniqueCount: number;
  } {
    const totalItems = queueItems.length;
    const remainingItems = currentIndex !== null ? Math.max(0, totalItems - currentIndex) : totalItems;
    const completedItems = currentIndex !== null ? Math.max(0, currentIndex) : 0;
    
    const uniqueItems = new Set(queueItems);
    const uniqueCount = uniqueItems.size;
    const hasDuplicates = uniqueCount < totalItems;

    return {
      totalItems,
      remainingItems,
      completedItems,
      hasDuplicates,
      uniqueCount,
    };
  }

  /**
   * Get human-readable queue position description
   */
  static getPositionDescription(currentIndex: number | null, queueLength: number): string {
    if (queueLength === 0) {
      return 'Empty queue';
    }
    
    if (currentIndex === null) {
      return 'No current item';
    }
    
    const position = currentIndex + 1; // 1-based for humans
    return `${position} of ${queueLength}`;
  }

  /**
   * Reorder array items (for drag & drop support)
   * Returns a new array with items reordered
   */
  static reorderArray<T>(array: T[], fromIndex: number, toIndex: number): T[] {
    if (!QueueUtils.isValidIndex(fromIndex, array.length) || !QueueUtils.isValidIndex(toIndex, array.length)) {
      return [...array]; // Return copy if indices are invalid
    }

    const newArray = [...array];
    const [movedItem] = newArray.splice(fromIndex, 1);
    newArray.splice(toIndex, 0, movedItem);
    
    return newArray;
  }

  /**
   * Calculate new current index after reordering
   * When items are reordered, we need to update the current index if it's affected
   */
  static calculateNewCurrentIndex(
    currentIndex: number | null, 
    fromIndex: number, 
    toIndex: number
  ): number | null {
    if (currentIndex === null) {
      return null;
    }

    // If the current item itself was moved
    if (currentIndex === fromIndex) {
      return toIndex;
    }

    // If current item is between fromIndex and toIndex, adjust accordingly
    const minIndex = Math.min(fromIndex, toIndex);
    const maxIndex = Math.max(fromIndex, toIndex);

    if (currentIndex >= minIndex && currentIndex <= maxIndex) {
      if (fromIndex < toIndex) {
        // Moving right: items between from+1 and to shift left
        if (currentIndex > fromIndex && currentIndex <= toIndex) {
          return currentIndex - 1;
        }
      } else {
        // Moving left: items between to and from-1 shift right
        if (currentIndex >= toIndex && currentIndex < fromIndex) {
          return currentIndex + 1;
        }
      }
    }

    return currentIndex; // No change needed
  }
}