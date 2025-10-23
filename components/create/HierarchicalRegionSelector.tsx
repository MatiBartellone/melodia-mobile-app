import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import AppText from '../AppText';
import { Chip } from './Chip';
import { COLORS } from '@/constants/colors';
import { Feather } from '@expo/vector-icons';
import catalogService from '@/services/catalogService';

interface Region {
  code: string;
  name: string;
  level: 'GLOBAL' | 'CONTINENT' | 'COUNTRY';
  parent?: string;
}

interface RegionGroup {
  level: 'GLOBAL' | 'CONTINENT' | 'COUNTRY';
  title: string;
  regions: Region[];
}

interface HierarchicalRegionSelectorProps {
  selectedRegions: string[];
  onSelectionChange: (regions: string[]) => void;
  mainTitle?: string;
  description?: string;
}

export default function HierarchicalRegionSelector({
  selectedRegions,
  onSelectionChange,
  mainTitle = "Regiones de disponibilidad",
  description = "Seleccioná las regiones donde estará disponible el contenido."
}: HierarchicalRegionSelectorProps) {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['GLOBAL']));
  const [processedRegions, setProcessedRegions] = useState<RegionGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch and process regions data from backend
  useEffect(() => {
    let active = true;
    
    const loadRegions = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const regionsData = await catalogService.availableRegions();
        
        if (!active) return;
        
        // Process the regions data from backend
        const regions: Region[] = [];
        
        if (Array.isArray(regionsData)) {
          regionsData.forEach((r: any) => {
            if (typeof r === 'string') {
              // Simple string format - try to infer level from code
              const region: Region = {
                code: r,
                name: r,
                level: inferRegionLevel(r)
              };
              
              // Try to infer parent for countries
              if (region.level === 'COUNTRY') {
                region.parent = inferParentContinent(r);
              }
              
              regions.push(region);
            } else if (r && typeof r === 'object') {
              // Object format with explicit structure
              regions.push({
                code: r.code || r.name || String(r),
                name: r.name || r.code || String(r),
                level: r.level || inferRegionLevel(r.code || r.name || String(r)),
                parent: r.parent
              });
            }
          });
        }
        
        // Group regions by level
        const groups: RegionGroup[] = [
          {
            level: 'GLOBAL',
            title: 'Global',
            regions: regions.filter(r => r.level === 'GLOBAL')
          },
          {
            level: 'CONTINENT',
            title: 'Continentes',
            regions: regions.filter(r => r.level === 'CONTINENT')
          },
          {
            level: 'COUNTRY',
            title: 'Países',
            regions: regions.filter(r => r.level === 'COUNTRY')
          }
        ];
        
        setProcessedRegions(groups);
      } catch (err) {
        console.error('Error loading regions:', err);
        if (active) {
          setError('Error cargando regiones');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    
    loadRegions();
    
    return () => {
      active = false;
    };
  }, []);

  // Helper function to infer region level from code
  const inferRegionLevel = (code: string): 'GLOBAL' | 'CONTINENT' | 'COUNTRY' => {
    if (code === 'GLOBAL') return 'GLOBAL';
    if (['AMER', 'EMEA', 'APAC'].includes(code)) return 'CONTINENT';
    return 'COUNTRY';
  };

  // Helper function to infer parent continent for countries
  const inferParentContinent = (countryCode: string): string | undefined => {
    const americanCountries = ['AR', 'BR', 'CL', 'UY', 'US', 'MX', 'CO', 'PE', 'CA'];
    const emeaCountries = ['ES', 'DE', 'FR', 'IT', 'UK'];
    const apacCountries = ['JP', 'AU', 'KR', 'CN', 'IN'];
    
    if (americanCountries.includes(countryCode)) return 'AMER';
    if (emeaCountries.includes(countryCode)) return 'EMEA';
    if (apacCountries.includes(countryCode)) return 'APAC';
    
    return undefined;
  };

  // Normalize regions: remove redundant selections (e.g., if GLOBAL is selected, remove all others)
  const normalizeRegions = (regions: string[]): string[] => {
    if (regions.includes('GLOBAL')) {
      return ['GLOBAL'];
    }

    // Get all continents and countries from processed regions
    const continents = processedRegions.find(g => g.level === 'CONTINENT')?.regions || [];
    const countries = processedRegions.find(g => g.level === 'COUNTRY')?.regions || [];
    
    const selectedContinents = regions.filter(r => continents.some(c => c.code === r));
    const selectedCountries = regions.filter(r => countries.some(c => c.code === r));
    
    // For each continent, check if all its countries are selected
    const normalizedRegions = [...selectedContinents];
    
    selectedCountries.forEach(country => {
      const countryData = countries.find(c => c.code === country);
      if (countryData?.parent) {
        // If parent continent is already selected, don't add individual country
        if (!selectedContinents.includes(countryData.parent)) {
          normalizedRegions.push(country);
        }
      } else {
        // Country without parent, add it
        normalizedRegions.push(country);
      }
    });
    
    return normalizedRegions;
  };

  const toggleRegion = (regionCode: string) => {
    let newSelection: string[];
    
    if (selectedRegions.includes(regionCode)) {
      // Remove region
      newSelection = selectedRegions.filter(r => r !== regionCode);
    } else {
      // Add region
      newSelection = [...selectedRegions, regionCode];
    }
    
    // Apply normalization
    const normalized = normalizeRegions(newSelection);
    onSelectionChange(normalized);
  };

  const toggleSection = (level: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(level)) {
      newExpanded.delete(level);
    } else {
      newExpanded.add(level);
    }
    setExpandedSections(newExpanded);
  };

  const selectAllInGroup = (group: RegionGroup) => {
    const groupCodes = group.regions.map(r => r.code);
    const allSelected = groupCodes.every(code => selectedRegions.includes(code));
    
    if (allSelected) {
      // Deselect all in this group
      const newSelection = selectedRegions.filter(r => !groupCodes.includes(r));
      const normalized = normalizeRegions(newSelection);
      onSelectionChange(normalized);
    } else {
      // Select all in this group
      const newSelection = [...new Set([...selectedRegions, ...groupCodes])];
      const normalized = normalizeRegions(newSelection);
      onSelectionChange(normalized);
    }
  };

  const clearAll = () => {
    onSelectionChange([]);
  };

  // Get expanded regions for display (what the user "effectively" has selected)
  const getEffectiveSelections = (): string[] => {
    if (selectedRegions.includes('GLOBAL')) {
      return processedRegions.flatMap(g => g.regions.map(r => r.code));
    }

    const countries = processedRegions.find(g => g.level === 'COUNTRY')?.regions || [];
    const continents = processedRegions.find(g => g.level === 'CONTINENT')?.regions || [];
    
    let effective: string[] = [...selectedRegions];
    
    // For each selected continent, add its countries if not already present
    selectedRegions.forEach(region => {
      const continent = continents.find(c => c.code === region);
      if (continent) {
        const continentCountries = countries.filter(c => c.parent === continent.code).map(c => c.code);
        effective = [...effective, ...continentCountries];
      }
    });
    
    return [...new Set(effective)];
  };

  const getSelectedSummary = () => {
    if (selectedRegions.length === 0) return "Ninguna región seleccionada";
    
    const effective = getEffectiveSelections();
    const normalized = selectedRegions;
    
    if (normalized.includes('GLOBAL')) {
      return "Disponibilidad global (todas las regiones)";
    }
    
    if (normalized.length === 1) {
      return `1 región configurada (${effective.length} efectivas)`;
    }
    
    return `${normalized.length} regiones configuradas (${effective.length} efectivas)`;
  };

  // Loading state
  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <AppText weight="bold" style={styles.mainTitle}>{mainTitle}</AppText>
          {description && (
            <AppText style={styles.description}>{description}</AppText>
          )}
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={COLORS.primary ?? '#1DB954'} size="large" />
          <AppText style={styles.loadingText}>Cargando regiones...</AppText>
        </View>
      </View>
    );
  }

  // Error state
  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <AppText weight="bold" style={styles.mainTitle}>{mainTitle}</AppText>
          {description && (
            <AppText style={styles.description}>{description}</AppText>
          )}
        </View>
        <View style={styles.errorContainer}>
          <Feather name="alert-circle" size={24} color="#ff3b30" />
          <AppText style={styles.errorText}>{error}</AppText>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <AppText weight="bold" style={styles.mainTitle}>{mainTitle}</AppText>
        {description && (
          <AppText style={styles.description}>{description}</AppText>
        )}
        
        {/* Summary and Clear */}
        <View style={styles.summaryRow}>
          <AppText style={styles.summary}>{getSelectedSummary()}</AppText>
          {selectedRegions.length > 0 && (
            <TouchableOpacity onPress={clearAll} style={styles.clearButton}>
              <AppText style={styles.clearText}>Limpiar</AppText>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Selected Regions Preview */}
      {selectedRegions.length > 0 && (
        <View style={styles.previewContainer}>
          <AppText style={styles.previewTitle}>Configuración actual:</AppText>
          <View style={styles.previewChips}>
            {selectedRegions.map((regionCode) => {
              const region = processedRegions
                .flatMap(g => g.regions)
                .find(r => r.code === regionCode);
              
              return (
                <View key={regionCode} style={styles.previewChip}>
                  <AppText style={styles.previewChipText}>
                    {region?.name || regionCode}
                  </AppText>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* Region Groups */}
      <ScrollView style={styles.groupsContainer} showsVerticalScrollIndicator={false}>
        {processedRegions.map((group) => {
          if (group.regions.length === 0) return null;
          
          const isExpanded = expandedSections.has(group.level);
          const effectiveSelections = getEffectiveSelections();
          
          // Calculate selected in group based on effective selections
          const selectedInGroup = group.regions.filter(r => effectiveSelections.includes(r.code)).length;
          const totalInGroup = group.regions.length;
          
          return (
            <View key={group.level} style={styles.group}>
              {/* Group Header */}
              <TouchableOpacity
                style={styles.groupHeader}
                onPress={() => toggleSection(group.level)}
              >
                <View style={styles.groupHeaderLeft}>
                  <Feather
                    name={isExpanded ? "chevron-down" : "chevron-right"}
                    size={20}
                    color="#fff"
                  />
                  <AppText weight="bold" style={styles.groupTitle}>
                    {group.title}
                  </AppText>
                  <AppText style={styles.groupCount}>
                    ({selectedInGroup}/{totalInGroup})
                  </AppText>
                </View>
                
                <TouchableOpacity
                  onPress={(e) => {
                    e.stopPropagation();
                    selectAllInGroup(group);
                  }}
                  style={styles.selectAllButton}
                >
                  <AppText style={styles.selectAllText}>
                    {selectedInGroup === totalInGroup ? "Quitar todos" : "Todos"}
                  </AppText>
                </TouchableOpacity>
              </TouchableOpacity>

              {/* Group Content */}
              {isExpanded && (
                <View style={styles.groupContent}>
                  <View style={styles.chipContainer}>
                    {group.regions.map((region) => {
                      const effectiveSelections = getEffectiveSelections();
                      const isEffectivelySelected = effectiveSelections.includes(region.code);
                      const isDirectlySelected = selectedRegions.includes(region.code);
                      
                      return (
                        <Chip
                          key={region.code}
                          label={region.name}
                          selected={isEffectivelySelected}
                          onPress={() => toggleRegion(region.code)}
                          style={!isDirectlySelected && isEffectivelySelected ? styles.inheritedSelection : undefined}
                        />
                      );
                    })}
                  </View>
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    marginBottom: 16,
  },
  mainTitle: {
    color: '#fff',
    fontSize: 20,
    marginBottom: 8,
  },
  description: {
    color: '#aaa',
    fontSize: 14,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 8,
  },
  summary: {
    color: '#fff',
    fontSize: 14,
  },
  clearButton: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: 'rgba(255,59,48,0.2)',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,59,48,0.3)',
  },
  clearText: {
    color: '#ff3b30',
    fontSize: 12,
    fontWeight: '600',
  },
  groupsContainer: {
    flex: 1,
    maxHeight: 300, // Prevent too much vertical space
  },
  group: {
    marginBottom: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    overflow: 'hidden',
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  groupHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  groupTitle: {
    color: '#fff',
    fontSize: 16,
    marginLeft: 8,
  },
  groupCount: {
    color: '#aaa',
    fontSize: 14,
    marginLeft: 8,
  },
  selectAllButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(96, 36, 192, 0.3)',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(96, 36, 192, 0.5)',
  },
  selectAllText: {
    color: '#9d7ff7',
    fontSize: 12,
    fontWeight: '600',
  },
  groupContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  inheritedSelection: {
    opacity: 0.7,
    borderStyle: 'dashed' as const,
  },
  previewContainer: {
    backgroundColor: 'rgba(96, 36, 192, 0.1)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(96, 36, 192, 0.3)',
  },
  previewTitle: {
    color: '#9d7ff7',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  previewChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  previewChip: {
    backgroundColor: 'rgba(96, 36, 192, 0.3)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(96, 36, 192, 0.5)',
  },
  previewChipText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    color: '#aaa',
    marginTop: 12,
    fontSize: 14,
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    flexDirection: 'row',
    gap: 8,
  },
  errorText: {
    color: '#ff3b30',
    fontSize: 14,
  },
});