import {
  Button,
  ButtonText,
  Center,
  FormControl,
  FormControlLabelText,
  Heading,
  InputField,
  Text,
  Modal,
  ModalBackdrop,
  FormControlLabel,
  ModalBody,
  ModalContent,
  VStack,
  Input,
  Slider,
  SliderTrack,
  SliderFilledTrack,
  SliderThumb,
  Switch,
  HStack,
} from '@gluestack-ui/themed';
import { useMemo, useState } from 'react';

export const SettingsModal = ({ settings, setSettings, onCompleteSettings }) => {
  const [showModal, setShowModal] = useState(false);
  const availableResolutions = useMemo(() => [128, 256, 512, 768, 1024], []);

  return (
    <Center>
      <Button
        py="$2.5"
        px="$3"
        bg="$darkBlue600"
        onPress={() => {
          setShowModal(true);
        }}
      >
        <ButtonText>Upload image</ButtonText>
      </Button>
      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
        }}
      >
        <ModalBackdrop />
        <ModalContent>
          <ModalBody p="$5">
            <VStack space="xs" mb="$4">
              <Heading>Change Settings</Heading>
            </VStack>
            <VStack space="md" py="$2">
              <FormControl>
                <FormControlLabel>
                  <FormControlLabelText>Resolution</FormControlLabelText>
                </FormControlLabel>
                <HStack mt="$4" justifyContent="space-between">
                  <Text>{`${availableResolutions[0]}x${availableResolutions[0]}`}</Text>
                  <Text>{`${availableResolutions[availableResolutions.length - 1]}x${availableResolutions[availableResolutions.length - 1]}`}</Text>
                </HStack>
                <Slider
                  my="$4"
                  defaultValue={
                    availableResolutions.findIndex((item) => item === settings.resizeImageWidth) *
                    (100 / (availableResolutions.length - 1))
                  }
                  step={100 / (availableResolutions.length - 1)}
                  size="sm"
                  sliderTrackHeight={2}
                  onChange={(v) => {
                    setSettings((settings) => ({
                      ...settings,
                      resizeImageWidth:
                        availableResolutions[v / (100 / (availableResolutions.length - 1))],
                      resizeImageHeight:
                        availableResolutions[v / (100 / (availableResolutions.length - 1))],
                    }));
                  }}
                >
                  <SliderTrack>
                    <SliderFilledTrack />
                  </SliderTrack>
                  <SliderThumb />
                </Slider>
              </FormControl>
            </VStack>
            <Button
              mt="$4"
              onPress={() => {
                onCompleteSettings();
                setShowModal(false);
              }}
            >
              <ButtonText>Save Changes</ButtonText>
            </Button>
          </ModalBody>
        </ModalContent>
      </Modal>
    </Center>
  );
};
