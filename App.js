import React, { useState, useEffect, useRef } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { 
  StyleSheet, 
  View, 
  TextInput, 
  Button, 
  Text, 
  Alert, 
  Platform, 
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  Modal,
  Pressable,
  RefreshControl,
  FlatList
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();


const API_URL = Platform.select({
  ios: 'http://192.168.1.37:8080',  
  android: 'http://192.168.1.37:8080', 
  default: 'http://192.168.1.37:8080'  
});

console.log('Platform:', Platform.OS);
console.log('Using API URL:', API_URL);


const testApiConnection = async () => {
  try {
    console.log('Testing API connection to:', API_URL);
    const response = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({ username: 'test', password: 'test' }),
    });
    console.log('API test response status:', response.status);
    const data = await response.json();
    console.log('API test response data:', data);
  } catch (error) {
    console.error('API test error:', {
      message: error.message,
      stack: error.stack,
      url: API_URL,
      platform: Platform.OS,
    });
  }
};

const LoginScreen = ({ navigation, onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);


  useEffect(() => {
    testApiConnection();
  }, []);

  const handleLoginPress = async () => {
    if (!username || !password) {
      Alert.alert('Error', 'Please enter both username and password');
      return;
    }

    setIsLoading(true);
    try {
      console.log('Attempting login to:', `${API_URL}/api/auth/login`);
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ 
          username, 
          password 
        }),
      });

      console.log('Login response status:', response.status);
      const data = await response.json();
      console.log('Login response data:', data);
      
      if (response.ok) {
        const success = await onLogin(username, password);
        if (!success) {
          Alert.alert('Error', 'Failed to process login response');
        }
      } else {
        Alert.alert('Login Failed', data.message || 'Invalid credentials');
      }
    } catch (error) {
      console.error('Login error details:', {
        message: error.message,
        stack: error.stack,
        cause: error.cause
      });
      
      let errorMessage = 'Failed to connect to server.';
      if (error.message.includes('Network request failed')) {
        errorMessage += ' Please check your network connection and make sure the server is running.';
      }
      
      Alert.alert('Connection Error', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Login</Text>
      <TextInput
        style={styles.input}
        placeholder="Username"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        editable={!isLoading}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        editable={!isLoading}
      />
      <TouchableOpacity 
        style={[styles.button, isLoading && styles.buttonDisabled]}
        onPress={handleLoginPress}
        disabled={isLoading}
      >
        <Text style={styles.buttonText}>
          {isLoading ? 'Logging in...' : 'Login'}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity 
        onPress={() => navigation.navigate('Signup')}
        disabled={isLoading}
      >
        <Text style={styles.linkText}>Don't have an account? Sign up</Text>
      </TouchableOpacity>
    </View>
  );
};

const SignUpScreen = ({ navigation, onSignup }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password) => {
    const minLength = 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    const errors = [];
    if (password.length < minLength) errors.push(`At least ${minLength} characters`);
    if (!hasUpperCase) errors.push('One uppercase letter');
    if (!hasLowerCase) errors.push('One lowercase letter');
    if (!hasNumbers) errors.push('One number');
    if (!hasSpecialChar) errors.push('One special character');

    return errors;
  };

  const validateForm = () => {
    const newErrors = {};

    
    if (username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    }

 
    if (!email) {
      newErrors.email = 'Email is required';
    } else if (!validateEmail(email)) {
      newErrors.email = 'Invalid email format';
    }

    const passwordErrors = validatePassword(password);
    if (passwordErrors.length > 0) {
      newErrors.password = 'Password must contain:\n• ' + passwordErrors.join('\n• ');
    }

    if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignupPress = async () => {
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    try {
      const success = await onSignup(username, password, email);
      if (!success) {
        Alert.alert('Error', 'Failed to create account');
      }
    } catch (error) {
      console.error('Signup error:', error);
      Alert.alert('Error', 'Failed to create account');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sign Up</Text>
      
      <TextInput
        style={[styles.input, errors.username && styles.inputError]}
        placeholder="Username"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        editable={!isLoading}
      />
      {errors.username && (
        <Text style={styles.errorText}>{errors.username}</Text>
      )}

      <TextInput
        style={[styles.input, errors.email && styles.inputError]}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        editable={!isLoading}
      />
      {errors.email && (
        <Text style={styles.errorText}>{errors.email}</Text>
      )}

      <TextInput
        style={[styles.input, errors.password && styles.inputError]}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        editable={!isLoading}
      />
      {errors.password && (
        <Text style={styles.errorText}>{errors.password}</Text>
      )}

      <TextInput
        style={[styles.input, errors.confirmPassword && styles.inputError]}
        placeholder="Confirm Password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureTextEntry
        editable={!isLoading}
      />
      {errors.confirmPassword && (
        <Text style={styles.errorText}>{errors.confirmPassword}</Text>
      )}

      <TouchableOpacity 
        style={[styles.button, isLoading && styles.buttonDisabled]}
        onPress={handleSignupPress}
        disabled={isLoading}
      >
        <Text style={styles.buttonText}>
          {isLoading ? 'Creating Account...' : 'Sign Up'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity 
        onPress={() => navigation.navigate('Login')}
        disabled={isLoading}
      >
        <Text style={styles.linkText}>Already have an account? Login</Text>
      </TouchableOpacity>
    </View>
  );
};


const GameCard = ({ game, onPress }) => (
  <TouchableOpacity style={styles.gameCard} onPress={onPress}>
    <Text style={styles.gameType}>
      {game?.sport ? game.sport.toUpperCase() : 'NO SPORT'}
    </Text>
    <Text style={styles.gameTime}>
      {game?.time ? new Date(game.time).toLocaleString() : 'NO TIME SET'}
    </Text>
    <Text style={styles.gameLocation}>
      {game?.location ? 
        `📍 Lat: ${game.location.latitude.toFixed(4)}, Lng: ${game.location.longitude.toFixed(4)}` :
        'NO LOCATION'
      }
    </Text>
  </TouchableOpacity>
);


const GameDetailModal = ({ game, visible, onClose, canDelete, onDelete, userData, onAttend }) => {
  const [isAttending, setIsAttending] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (game && visible) {
      fetchParticipants();
      checkAttendance();
    }
  }, [game, visible]);

  const fetchParticipants = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/games/${game.id}/participants`, {
        headers: { Authorization: `Bearer ${userData.token}` }
      });
      setParticipants(response.data);
    } catch (error) {
      console.error('Error fetching participants:', error);
    }
  };

  const checkAttendance = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/games/${game.id}/attendance`, {
        headers: { Authorization: `Bearer ${userData.token}` }
      });
      setIsAttending(response.data.isAttending);
    } catch (error) {
      console.error('Error checking attendance:', error);
    }
  };

  const handleAttendance = async () => {
    try {
      setIsLoading(true);
      if (isAttending) {
        await axios.delete(`${API_URL}/api/games/${game.id}/attendance`, {
          headers: { Authorization: `Bearer ${userData.token}` }
        });
      } else {
        await axios.post(`${API_URL}/api/games/${game.id}/attendance`, {}, {
          headers: { Authorization: `Bearer ${userData.token}` }
        });
      }
      await fetchParticipants();
      setIsAttending(!isAttending);
    } catch (error) {
      console.error('Error updating attendance:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to update attendance');
    } finally {
      setIsLoading(false);
    }
  };

  if (!game) return null;

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>
            {game?.sport ? game.sport.toUpperCase() : 'NO SPORT'}
          </Text>
          <Text style={styles.modalText}>
            Time: {game?.time ? new Date(game.time).toLocaleString() : 'NO TIME SET'}
          </Text>
          
          {game?.location && (
            <View style={styles.miniMapContainer}>
              <MapView
                style={styles.miniMap}
                initialRegion={{
                  latitude: game.location.latitude,
                  longitude: game.location.longitude,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                }}
                scrollEnabled={false}
              >
                <Marker coordinate={game.location} />
              </MapView>
            </View>
          )}

          <View style={styles.participantsContainer}>
            <Text style={styles.participantsTitle}>Participants ({participants.length}):</Text>
            <ScrollView style={styles.participantsList}>
              {participants.map((participant, index) => (
                <Text key={index} style={styles.participantItem}>
                  {participant.username} {participant.id === game.creatorId ? '(Creator)' : ''}
                </Text>
              ))}
            </ScrollView>
          </View>

          <TouchableOpacity 
            style={[
              styles.modalButton,
              isAttending ? styles.leaveButton : styles.attendButton,
              isLoading && styles.buttonDisabled
            ]}
            onPress={handleAttendance}
            disabled={isLoading}
          >
            <Text style={styles.modalButtonText}>
              {isLoading ? 'Processing...' : (isAttending ? 'Leave Game' : 'Join Game')}
            </Text>
          </TouchableOpacity>

          {canDelete && (
            <TouchableOpacity 
              style={[styles.modalButton, styles.deleteButton]}
              onPress={onDelete}
            >
              <Text style={[styles.modalButtonText, styles.deleteButtonText]}>
                Delete Game
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.modalButton} onPress={onClose}>
            <Text style={styles.modalButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};


const GamesListScreen = ({ userData }) => {
  const [games, setGames] = useState([]);
  const [selectedGame, setSelectedGame] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchGames();
  }, []);

  const fetchGames = async () => {
    try {
      if (!userData?.token) {
        console.log('No token available');
        return;
      }

      const response = await axios.get(`${API_URL}/api/games`, {
        headers: { Authorization: `Bearer ${userData.token}` }
      });

      console.log('Games response:', response.data);
      setGames(response.data);
    } catch (error) {
      console.error('Error fetching games:', error.response?.data || error);
      Alert.alert('Error', 'Failed to fetch games');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const handleDeleteGame = async (gameId) => {
    try {
      if (!userData?.token) {
        Alert.alert('Error', 'You need to be logged in to delete games');
        return;
      }

      console.log('Attempting to delete game:', {
        gameId,
        userId: userData?.userId
      });

      const response = await axios.delete(`${API_URL}/api/games/${gameId}`, {
        headers: { Authorization: `Bearer ${userData.token}` }
      });

      console.log('Delete response:', response.data);
      Alert.alert('Success', 'Game deleted successfully');
      fetchGames();
      setModalVisible(false);
      setSelectedGame(null);
    } catch (error) {
      console.error('Delete error:', error.response?.data || error);
      const message = error.response?.data?.message || 'Failed to delete game';
      Alert.alert('Error', message);
    }
  };

  const checkCanDelete = (game) => {
    if (!userData?.userId || !game?.creatorId) {
      console.log('Cannot delete - missing data:', {
        userId: userData?.userId,
        creatorId: game?.creatorId
      });
      return false;
    }

    const canDelete = game.creatorId === userData.userId;
    console.log('Can delete check:', {
      gameId: game.id,
      creatorId: game.creatorId,
      userId: userData.userId,
      canDelete
    });

    return canDelete;
  };

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    fetchGames();
  }, []);

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.gamesList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {games.map((game) => (
          <GameCard
            key={game.id}
            game={game}
            onPress={() => {
              setSelectedGame(game);
              setModalVisible(true);
            }}
          />
        ))}
      </ScrollView>
      <GameDetailModal
        game={selectedGame}
        visible={modalVisible}
        onClose={() => {
          setModalVisible(false);
          setSelectedGame(null);
        }}
        canDelete={selectedGame ? checkCanDelete(selectedGame) : false}
        onDelete={() => {
          Alert.alert(
            'Delete Game',
            'Are you sure you want to delete this game?',
            [
              { text: 'Cancel', style: 'cancel' },
              { 
                text: 'Delete', 
                onPress: () => handleDeleteGame(selectedGame.id),
                style: 'destructive'
              }
            ]
          );
        }}
        userData={userData}
      />
    </View>
  );
};


const MapScreen = ({ userData }) => {
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [gameType, setGameType] = useState('soccer');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pickerMode, setPickerMode] = useState('date');
  const [tempDate, setTempDate] = useState(new Date());

  useEffect(() => {
    (async () => {
      try {
        setIsLoading(true);
        
        // Request location permission
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setErrorMsg('Permission to access location was denied');
          return;
        }

        // Get current location
        let location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });

        setCurrentLocation({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        });
      } catch (error) {
        setErrorMsg('Error getting location: ' + error.message);
        console.error('Location error:', error);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const handleMapPress = (event) => {
    setSelectedLocation(event.nativeEvent.coordinate);
    setShowCreateForm(true);
  };

  const createGameSession = async () => {
    if (!selectedLocation) {
      Alert.alert('Error', 'Please select a location on the map');
      return;
    }

    if (!userData?.token) {
      Alert.alert('Error', 'Authentication token not found');
      return;
    }

    try {
      console.log('Creating game with token:', userData.token);
      const response = await axios.post(
        `${API_URL}/api/games/create`,
        {
          location: selectedLocation,
          time: selectedDate.toISOString(),
          sport: gameType,
        },
        {
          headers: {
            'Authorization': `Bearer ${userData.token}`,
            'Content-Type': 'application/json',
          }
        }
      );
      
      console.log('Game creation response:', response.data);
      Alert.alert('Success', 'Game session created!');
      setSelectedLocation(null);
      setShowCreateForm(false);
    } catch (error) {
      console.error('Game creation error:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
      const message = error.response?.data?.message || 'Failed to create game session';
      Alert.alert('Error', message);
    }
  };

  const sportTypes = ['Soccer', 'Basketball', 'Tennis', 'Volleyball', 'Brawl Stars'];

  const onDateChange = (event, selectedDate) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
      if (selectedDate) {
        setSelectedDate(selectedDate);
      }
    } else {
      setTempDate(selectedDate || tempDate);
    }
  };

  const renderDateTimePicker = () => {
    if (Platform.OS === 'android') {
      if (!showDatePicker) return null;
      return (
        <DateTimePicker
          value={selectedDate}
          mode={pickerMode}
          is24Hour={true}
          display="default"
          onChange={onDateChange}
        />
      );
    }

    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={showDatePicker}
        onRequestClose={() => {
          setShowDatePicker(false);
        }}
      >
        <View style={styles.centeredView}>
          <View style={styles.modalView}>
            <View style={styles.pickerHeader}>
              <TouchableOpacity
                onPress={() => {
                  setShowDatePicker(false);
                  setTempDate(selectedDate);
                }}
              >
                <Text style={styles.headerButton}>Cancel</Text>
              </TouchableOpacity>
              <Text style={styles.headerTitle}>
                Select {pickerMode === 'date' ? 'Date' : 'Time'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  if (pickerMode === 'date') {
                    setPickerMode('time');
                  } else {
                    setSelectedDate(tempDate);
                    setShowDatePicker(false);
                  }
                }}
              >
                <Text style={styles.headerButton}>
                  {pickerMode === 'date' ? 'Next' : 'Done'}
                </Text>
              </TouchableOpacity>
            </View>
            <View style={styles.pickerContainer}>
              <DateTimePicker
                value={tempDate}
                mode={pickerMode}
                display="spinner"
                onChange={onDateChange}
                textColor="black"
                themeVariant="light"
                style={styles.dateTimePicker}
              />
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#0000ff" />
        <Text>Getting location...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        onPress={handleMapPress}
        initialRegion={currentLocation}
        showsUserLocation={true}
        showsMyLocationButton={true}
      >
        {selectedLocation && (
          <Marker
            coordinate={selectedLocation}
            title="Selected Location"
            description="Tap 'Create Game Session' to set up a game here"
          />
        )}
      </MapView>
      
      {showCreateForm && (
        <View style={styles.createForm}>
          <Text style={styles.formLabel}>Select Sport Type:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {sportTypes.map((sport) => (
              <TouchableOpacity
                key={sport}
                style={[
                  styles.sportButton,
                  gameType.toLowerCase() === sport.toLowerCase() && styles.sportButtonActive
                ]}
                onPress={() => setGameType(sport.toLowerCase())}
              >
                <Text style={[
                  styles.sportButtonText,
                  gameType.toLowerCase() === sport.toLowerCase() && styles.sportButtonTextActive
                ]}>{sport}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.dateTimeButtons}>
            <TouchableOpacity
              style={styles.dateTimeButton}
              onPress={() => {
                setPickerMode('date');
                setTempDate(selectedDate);
                setShowDatePicker(true);
              }}
            >
              <Text style={styles.dateTimeButtonText}>
                Date: {selectedDate.toLocaleDateString()}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dateTimeButton}
              onPress={() => {
                setPickerMode('time');
                setTempDate(selectedDate);
                setShowDatePicker(true);
              }}
            >
              <Text style={styles.dateTimeButtonText}>
                Time: {selectedDate.toLocaleTimeString()}
              </Text>
            </TouchableOpacity>
          </View>

          {renderDateTimePicker()}

          <Button title="Create Game Session" onPress={createGameSession} />
          <Button
            title="Cancel"
            onPress={() => {
              setShowCreateForm(false);
              setSelectedLocation(null);
            }}
            color="red"
          />
        </View>
      )}
    </View>
  );
};


const getMarkerColor = (sport) => {
  if (!sport) return '#757575'; // Default color for undefined sport
  
  const colors = {
    soccer: '#4CAF50',
    basketball: '#FF9800',
    tennis: '#2196F3',
    volleyball: '#E91E63',
    brawlstars: '#FF9855',
    default: '#757575'
  };
  return colors[sport.toLowerCase()] || colors.default;
};


const AllGamesMapScreen = ({ userData }) => {
  const [games, setGames] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedGame, setSelectedGame] = useState(null);
  const [region, setRegion] = useState({
    latitude: 38.3246,
    longitude: 26.6395,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  });
  const mapRef = useRef(null);

  useEffect(() => {
    fetchGames();
    getCurrentLocation();
  }, []);

  const getCurrentLocation = async () => {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is needed to show nearby games.');
        return;
      }

      let location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const newRegion = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      };

      setRegion(newRegion);
      mapRef.current?.animateToRegion(newRegion, 1000);
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  const fetchGames = async () => {
    try {
      setIsRefreshing(true);
      const response = await axios.get(`${API_URL}/api/games`, {
        headers: {
          'Authorization': `Bearer ${userData.token}`
        }
      });
      console.log('Loaded games for map:', response.data);
      setGames(response.data);
    } catch (error) {
      console.error('Error fetching games for map:', error);
      Alert.alert('Error', 'Failed to load games');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleMarkerPress = (game) => {
    setSelectedGame(game);
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={region}
        showsUserLocation={true}
        showsMyLocationButton={true}
      >
        {games.map((game) => (
          <Marker
            key={game.id}
            coordinate={game.location}
            title={`${game.sport} - ${new Date(game.time).toLocaleString()}`}
            description={`Created by: ${game.creatorUsername}`}
            pinColor={getMarkerColor(game.sport)}
            onPress={() => handleMarkerPress(game)}
          >
            <View style={styles.markerContainer}>
              <View style={[styles.marker, { backgroundColor: getMarkerColor(game.sport) }]} />
            </View>
          </Marker>
        ))}
      </MapView>

      {selectedGame && (
        <View style={styles.gameInfoCard}>
          <View style={styles.gameInfoContent}>
            <Text style={styles.gameInfoTitle}>
              {selectedGame.sport.toUpperCase()}
            </Text>
            <Text style={styles.gameInfoTime}>
              {new Date(selectedGame.time).toLocaleString()}
            </Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setSelectedGame(null)}
            >
              <Text style={styles.closeButtonText}>×</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.gameInfoCreator}>
            Created by: {selectedGame.creatorUsername}
          </Text>
        </View>
      )}
      
      <TouchableOpacity 
        style={styles.refreshButton}
        onPress={fetchGames}
        disabled={isRefreshing}
      >
        <Ionicons 
          name={isRefreshing ? "refresh-circle" : "refresh-circle-outline"} 
          size={30} 
          color="white" 
        />
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.locationButton}
        onPress={getCurrentLocation}
      >
        <Ionicons name="locate" size={24} color="white" />
      </TouchableOpacity>
    </View>
  );
};


const MainAppTabs = ({ userData, onLogout }) => {
  const getHeaderRight = (navigation) => {
    return (
      <TouchableOpacity 
        style={styles.signOutButton}
        onPress={() => {
          Alert.alert(
            'Sign Out',
            'Are you sure you want to sign out?',
            [
              {
                text: 'Cancel',
                style: 'cancel'
              },
              {
                text: 'Sign Out',
                onPress: async () => {
                  try {
                    await AsyncStorage.removeItem('userToken');
                    await AsyncStorage.removeItem('userData');
                    onLogout();
                  } catch (error) {
                    console.error('Error signing out:', error);
                  }
                },
                style: 'destructive'
              }
            ]
          );
        }}
      >
        <Ionicons name="log-out-outline" size={24} color="#FF3B30" />
      </TouchableOpacity>
    );
  };

  return (
    <Tab.Navigator
      screenOptions={({ route, navigation }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === 'Create Game') {
            iconName = focused ? 'add-circle' : 'add-circle-outline';
          } else if (route.name === 'Games List') {
            iconName = focused ? 'list' : 'list-outline';
          } else if (route.name === 'Map View') {
            iconName = focused ? 'map' : 'map-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        headerRight: () => getHeaderRight(navigation),
        headerRightContainerStyle: styles.headerRightContainer
      })}
    >
      <Tab.Screen name="Create Game">
        {props => <MapScreen {...props} userData={userData} />}
      </Tab.Screen>
      <Tab.Screen name="Games List">
        {props => <GamesListScreen {...props} userData={userData} />}
      </Tab.Screen>
      <Tab.Screen name="Map View">
        {props => <AllGamesMapScreen {...props} userData={userData} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
};

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userData, setUserData] = useState({
    userId: null,
    username: null,
    token: null
  });

  const handleLogin = async (username, password) => {
    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();
      
      if (response.ok) {
        console.log('Login successful:', {
          userId: data.userId,
          username: data.username
        });
        
        setUserData({
          userId: data.userId,
          username: data.username,
          token: data.token
        });
        setIsAuthenticated(true);
        return true;
      } else {
        console.log('Login failed:', data.message);
        Alert.alert('Login Failed', data.message);
        return false;
      }
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert('Error', 'Failed to connect to server');
      return false;
    }
  };

  const handleSignup = async (username, password, email) => {
    try {
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password, email }),
      });

      const data = await response.json();
      
      if (response.ok) {
        console.log('Signup successful:', {
          userId: data.userId,
          username: data.username
        });
        
        setUserData({
          userId: data.userId,
          username: data.username,
          token: data.token
        });
        setIsAuthenticated(true);
        return true;
      } else {
        console.log('Signup failed:', data.message);
        Alert.alert('Signup Failed', data.message);
        return false;
      }
    } catch (error) {
      console.error('Signup error:', error);
      Alert.alert('Error', 'Failed to connect to server');
      return false;
    }
  };

  const handleLogout = () => {
    setUserData({
      userId: null,
      username: null,
      token: null
    });
    setIsAuthenticated(false);
  };

  return (
    <NavigationContainer>
      <Stack.Navigator>
        {!isAuthenticated ? (
          <>
            <Stack.Screen name="Login">
              {props => <LoginScreen {...props} onLogin={handleLogin} />}
            </Stack.Screen>
            <Stack.Screen name="Signup">
              {props => <SignUpScreen {...props} onSignup={handleSignup} />}
            </Stack.Screen>
          </>
        ) : (
          <>
            <Stack.Screen name="Main" options={{ headerShown: false }}>
              {props => <MainAppTabs {...props} userData={userData} onLogout={handleLogout} />}
            </Stack.Screen>
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 15,
    marginBottom: 15,
    fontSize: 16,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 15,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  linkText: {
    color: '#007AFF',
    textAlign: 'center',
    fontSize: 16,
  },
  map: {
    flex: 1,
  },
  gameItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  welcome: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  createForm: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  sportButton: {
    padding: 10,
    marginRight: 10,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    minWidth: 100,
    alignItems: 'center',
  },
  sportButtonActive: {
    backgroundColor: '#007AFF',
  },
  sportButtonText: {
    fontSize: 16,
  },
  dateTimeButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 10,
  },
  dateTimeButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    padding: 15,
    borderRadius: 10,
    marginHorizontal: 5,
  },
  dateTimeButtonText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#007AFF',
  },
  centeredView: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalView: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -4,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  pickerContainer: {
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateTimePicker: {
    height: 200,
    width: Platform.OS === 'ios' ? '100%' : undefined,
    backgroundColor: 'white',
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: 'white',
  },
  headerButton: {
    color: '#007AFF',
    fontSize: 17,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: 'black',
  },
  gamesList: {
    padding: 10,
  },
  gameCard: {
    backgroundColor: 'white',
    padding: 15,
    marginVertical: 8,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  gameType: {
    fontSize: 18,
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
  gameTime: {
    fontSize: 16,
    color: '#666',
    marginVertical: 5,
  },
  gameLocation: {
    fontSize: 14,
    color: '#888',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 20,
    width: '90%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    textTransform: 'capitalize',
  },
  modalText: {
    fontSize: 16,
    marginBottom: 10,
  },
  miniMapContainer: {
    height: 200,
    marginVertical: 10,
    borderRadius: 10,
    overflow: 'hidden',
  },
  miniMap: {
    flex: 1,
  },
  modalButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  modalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  markerContainer: {
    alignItems: 'center',
  },
  marker: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'white',
  },
  gameInfoCard: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  gameInfoContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  gameInfoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  gameInfoTime: {
    fontSize: 14,
    color: '#666',
    flex: 2,
  },
  closeButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  closeButtonText: {
    fontSize: 18,
    color: '#666',
    lineHeight: 22,
  },
  refreshButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    backgroundColor: '#007AFF',
    borderRadius: 30,
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  gameInfoCreator: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },
  deleteButton: {
    backgroundColor: '#FF3B30',
    marginBottom: 10,
  },
  deleteButtonText: {
    color: 'white',
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  participantsContainer: {
    marginTop: 15,
    marginBottom: 10,
  },
  participantsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  participantsList: {
    maxHeight: 100,
  },
  participantItem: {
    fontSize: 14,
    paddingVertical: 3,
  },
  attendButton: {
    backgroundColor: '#4CAF50',
  },
  leaveButton: {
    backgroundColor: '#FF9800',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  signOutButton: {
    marginRight: 15,
    padding: 8,
  },
  headerRightContainer: {
    marginRight: 10,
  },
  inputError: {
    borderColor: '#FF3B30',
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 12,
    marginTop: -10,
    marginBottom: 10,
    marginLeft: 5,
  },
  locationButton: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    backgroundColor: '#007AFF',
    borderRadius: 30,
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
});
