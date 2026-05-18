import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DressCard } from '@/src/components/customer/DressCard';
import { Button } from '@/src/components/ui/button';
import { STYLE_CATEGORIES, isAllStyles } from '@/src/constants/styleCategories';
import { subscribeCustomerMarketplace } from '@/src/services/customer-data.service';
import { useCustomerStore } from '@/src/store/customerStore';
import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';

export function SearchScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const searchQuery = useCustomerStore((state) => state.searchQuery);
  const selectedCategory = useCustomerStore((state) => state.selectedCategory);
  const setSearchQuery = useCustomerStore((state) => state.setSearchQuery);
  const setFilters = useCustomerStore((state) => state.setFilters);
  const setSelectedCategory = useCustomerStore((state) => state.setSelectedCategory);

  const [firebaseDresses, setFirebaseDresses] = useState([]);
  const [activeFilterSheet, setActiveFilterSheet] = useState(null);
  const [minRating, setMinRating] = useState('4');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState(selectedCategory);
  const routeCategory = Array.isArray(params.category) ? params.category[0] : params.category;

  // Subscribe to Firebase dresses in real-time
  useEffect(() => {
    const unsubscribe = subscribeCustomerMarketplace((data) => {
      setFirebaseDresses(data.dresses || []);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!routeCategory) {
      return undefined;
    }

    const nextCategory = routeCategory === 'Kente' ? 'Traditional' : routeCategory;
    setCategory(nextCategory);
    setSelectedCategory(nextCategory);
    return undefined;
  }, [routeCategory, setSelectedCategory]);

  useEffect(() => {
    setCategory(selectedCategory);
  }, [selectedCategory]);

  const results = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return firebaseDresses.filter((dress) => {
      const matchesQuery =
        !query ||
        [dress.title, dress.tailorName, dress.category, dress.fabricType, dress.description]
          .join(' ')
          .toLowerCase()
          .includes(query);

      const matchesCategory = isAllStyles(category) || matchesStyleCategory(dress, category);
      const matchesRating = !minRating || dress.rating >= Number(minRating);
      const matchesMinPrice = !minPrice || dress.price >= Number(minPrice);
      const matchesMaxPrice = !maxPrice || dress.price <= Number(maxPrice);
      const matchesLocation = !location || dress.tailorName.toLowerCase().includes(location.toLowerCase());

      return matchesQuery && matchesCategory && matchesRating && matchesMinPrice && matchesMaxPrice && matchesLocation;
    });
  }, [category, firebaseDresses, location, maxPrice, minPrice, minRating, searchQuery]);

  const showEmpty = results.length === 0 && firebaseDresses.length > 0;
  const isLoading = firebaseDresses.length === 0;

  const applyFilters = () => {
    setFilters({
      category,
      minRating,
      minPrice,
      maxPrice,
      location,
    });
    setSelectedCategory(category);
    setActiveFilterSheet(null);
  };

  const clearAll = () => {
    setSearchQuery('');
    setFilters({});
    setSelectedCategory('All styles');
    setCategory('All styles');
    setMinRating('4');
    setMinPrice('');
    setMaxPrice('');
    setLocation('');
  };

  return (
    <SafeAreaView style={styles.scaffold}>
      <View style={styles.header}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={Colors.gold} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search dresses, vendors, styles…"
            placeholderTextColor={Colors.muted}
            autoFocus
            style={styles.searchInput}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={10}>
              <Ionicons name="close-circle" size={18} color={Colors.muted} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRail}>
          {['Category', 'Price range', 'Location', 'Rating'].map((item) => (
            <Pressable key={item} onPress={() => setActiveFilterSheet(item)} style={styles.filterChip}>
              <Text style={styles.filterChipText}>{item}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <Text style={styles.resultsCount}>{results.length} results</Text>

      {isLoading ? (
        <View style={styles.skeletonWrap}>
          {Array.from({ length: 4 }).map((_, index) => (
            <SkeletonCard key={index} />
          ))}
        </View>
      ) : showEmpty ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyCircle} />
          <Text style={styles.emptyTitle}>No dresses found</Text>
          <Text style={styles.emptySubtitle}>Try a different search or filter</Text>
          <View style={styles.emptyButtonWrap}>
            <Button label="Browse all dresses" onPress={clearAll} />
          </View>
        </View>
      ) : (
        <FlatList
          data={results}
          numColumns={2}
          keyExtractor={(item) => item.id}
          columnWrapperStyle={styles.column}
          contentContainerStyle={styles.gridContent}
          renderItem={({ item }) => (
            <View style={styles.gridItem}>
              <DressCard
                dress={item}
                layout="grid"
                onPress={() => router.push(`/dress/${item.id}`)}
                onWishlist={() => {}}
              />
            </View>
          )}
        />
      )}

      <FilterSheet
        visible={Boolean(activeFilterSheet)}
        title={activeFilterSheet}
        category={category}
        setCategory={setCategory}
        minRating={minRating}
        setMinRating={setMinRating}
        minPrice={minPrice}
        setMinPrice={setMinPrice}
        maxPrice={maxPrice}
        setMaxPrice={setMaxPrice}
        location={location}
        setLocation={setLocation}
        onClose={() => setActiveFilterSheet(null)}
        onApply={applyFilters}
      />
    </SafeAreaView>
  );
}

function matchesStyleCategory(dress, category) {
  if (isAllStyles(category)) {
    return true;
  }

  if (category === 'Kente') {
    const fabric = `${dress.fabricType ?? ''} ${dress.title ?? ''} ${dress.description ?? ''}`.toLowerCase();
    return fabric.includes('kente') || dress.category === 'Traditional';
  }

  return dress.category === category;
}

function SkeletonCard() {
  return (
    <View style={styles.skeletonCard}>
      <View style={styles.skeletonImage} />
      <View style={styles.skeletonLineLarge} />
      <View style={styles.skeletonLineMedium} />
      <View style={styles.skeletonLineSmall} />
    </View>
  );
}

function FilterSheet({
  visible,
  title,
  onClose,
  onApply,
  category,
  setCategory,
  minRating,
  setMinRating,
  minPrice,
  setMinPrice,
  maxPrice,
  setMaxPrice,
  location,
  setLocation,
}) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.sheetOverlay} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.sheetHandle} />
        <Text style={styles.sheetTitle}>{title}</Text>
        <ScrollView contentContainerStyle={styles.sheetContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.sheetSection}>Category</Text>
          <View style={styles.sheetGrid}>
            {STYLE_CATEGORIES.map((item) => (
              <Chip key={item} label={item} selected={category === item} onPress={() => setCategory(item)} />
            ))}
          </View>

          <Text style={styles.sheetSection}>Price range</Text>
          <View style={styles.row}>
            <InputField label="Min" value={minPrice} onChangeText={setMinPrice} />
            <InputField label="Max" value={maxPrice} onChangeText={setMaxPrice} />
          </View>

          <Text style={styles.sheetSection}>Location</Text>
          <InputField label="City name" value={location} onChangeText={setLocation} />

          <Text style={styles.sheetSection}>Rating</Text>
          <View style={styles.ratingRow}>
            {['3', '4', '4.5', '5'].map((item) => (
              <Chip
                key={item}
                label={`${item}+`}
                selected={minRating === item}
                onPress={() => setMinRating(item)}
              />
            ))}
          </View>
        </ScrollView>

        <View style={styles.sheetFooter}>
          <Button label={`Show results`} onPress={onApply} />
        </View>
      </View>
    </Modal>
  );
}

function Chip({ label, selected, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, selected ? styles.chipActive : styles.chipInactive]}>
      <Text style={[styles.chipText, selected ? styles.chipTextActive : styles.chipTextInactive]}>
        {label}
      </Text>
    </Pressable>
  );
}

function InputField({ label, value, onChangeText }) {
  return (
    <View style={styles.inputWrap}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={Colors.muted}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  scaffold: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  header: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: Colors.cream,
  },
  searchBar: {
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderColor: Colors.goldBorder,
    borderRadius: 12,
    height: 48,
    paddingHorizontal: 14,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    color: Colors.ink,
    fontFamily: Typography.body,
    fontSize: 14,
    paddingVertical: 0,
  },
  filterRail: {
    marginTop: 10,
    gap: 8,
  },
  filterChip: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    marginRight: 8,
  },
  filterChipText: {
    color: Colors.inkSoft,
    fontFamily: Typography.body,
    fontSize: 12,
  },
  resultsCount: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
  },
  gridContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  column: {
    gap: 10,
  },
  gridItem: {
    flex: 1,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  emptyCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.creamDark,
    marginBottom: 14,
  },
  emptyTitle: {
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 16,
  },
  emptySubtitle: {
    marginTop: 6,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 13,
  },
  emptyButtonWrap: {
    marginTop: 14,
  },
  skeletonWrap: {
    paddingHorizontal: 16,
    gap: 12,
  },
  skeletonCard: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    overflow: 'hidden',
    flex: 1,
  },
  skeletonImage: {
    height: 160,
    backgroundColor: Colors.creamDark,
  },
  skeletonLineLarge: {
    marginTop: 10,
    marginHorizontal: 10,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.creamDark,
  },
  skeletonLineMedium: {
    marginTop: 8,
    marginHorizontal: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.creamDark,
  },
  skeletonLineSmall: {
    marginTop: 8,
    marginHorizontal: 10,
    marginBottom: 10,
    height: 10,
    width: '55%',
    borderRadius: 5,
    backgroundColor: Colors.creamDark,
  },
  sheetOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  sheet: {
    marginTop: 'auto',
    backgroundColor: Colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    minHeight: '50%',
    maxHeight: '85%',
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.creamDark,
    alignSelf: 'center',
    marginTop: 8,
  },
  sheetTitle: {
    marginTop: 10,
    marginHorizontal: 16,
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 20,
  },
  sheetContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 100,
  },
  sheetSection: {
    marginTop: 10,
    marginBottom: 8,
    color: Colors.muted,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  sheetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  ratingRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1,
    marginRight: 8,
    marginBottom: 8,
  },
  chipActive: {
    backgroundColor: Colors.goldPale,
    borderColor: Colors.gold,
  },
  chipInactive: {
    backgroundColor: Colors.white,
    borderColor: Colors.goldBorder,
  },
  chipText: {
    fontSize: 12,
  },
  chipTextActive: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
  },
  chipTextInactive: {
    color: Colors.inkSoft,
    fontFamily: Typography.body,
  },
  inputWrap: {
    flex: 1,
  },
  inputLabel: {
    color: Colors.muted,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
    marginBottom: 6,
  },
  input: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    borderRadius: 12,
    height: 48,
    paddingHorizontal: 14,
    color: Colors.ink,
    fontFamily: Typography.body,
    fontSize: 14,
  },
  sheetFooter: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 12,
  },
});

export default SearchScreen;
